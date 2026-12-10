import config from 'exm-config'
import logger from '../lib/logger'
import { get, debounce } from 'lodash'

import constants from '../lib/constants'
import { getDeviceId } from '../lib/messageHelper'
import { addHyphens } from '../lib/credentialsHelper'
import * as actionTypes from './actionTypes'
import { captureSweepsEnrollData, resetSweepsSession } from './sweeps.actions'
import { updateLocalDNDServiceRoom } from './cabin.actions'
import { clearPrefetchQueue } from './prefetch.actions'

export const randomBetween = (min, max) => {
  return Math.floor(Math.random() * (max - min + 1)) + min;
};

/**
 * Debounced handler for credential change events.
 * Batches multiple credential add/remove events together to avoid redundant
 * DND service updates. This is essential since mqtt events often come in bursts.
 */
export const debouncedCredentialChangeHandler = debounce((source, dispatch) => {
  logger.debug(`Credential change detected from ${source}, updating DND service`)
  return dispatch(updateLocalDNDServiceRoom(source));
}, 3000, { leading: false, trailing: true });

/**
 * Debounced handler for MQTT events. Waits 2 seconds after first event
 * to let the service settle before processing, since credential events often come in bursts.
 */
export const delayedDebouncedMqttEventHandler = (dispatch) => setTimeout(() => {
  const now = new Date().toLocaleTimeString();
  logger.debug(`MQTT event batch processed at ${now}`);
  debouncedCredentialChangeHandler('mqtt', dispatch);
}, 2000);

const timers = {}

export function incomingData(data) {
  //logger.debug(`incomingData: ${JSON.stringify(data, null, 2)}`)
  return function (dispatch, getState) {
    const state = getState()

    if ( data.data && !data.data.id ) {
      data.data.id = constants.UNKNOWN_DEVICE_ID
    }

    // runs when a guest is added to the guestlist
    if (data.type === constants.CREDENTIAL_ADD_EVENT) {
      debouncedCredentialChangeHandler('credentialAdd', dispatch);
      return;
    }

    // runs when a guest is removed from the guestlist
    if ( data.type === constants.CREDENTIAL_REMOVE_EVENT ) {
      const credentials = get(state, 'credentials', [])
      const deviceId = getDeviceId(data.data)
      const credential = credentials.find(c => getDeviceId(c) === deviceId)
      const uiid = get(credential, 'information.uiid', '')

      if (uiid) {
        debouncedCredentialChangeHandler('credentialRemove', dispatch);
      } else {
        logger.debug(`CREDENTIAL_REMOVE_EVENT: User id was not found when trying to remove credentials for device id ${deviceId}`)
      }

      // Remove granted authentication timeout
      timeoutHandler(dispatch, data, undefined, getState)
      return
    }

    // this runs when the server removes all the guests from the guestlist
    if ( data.type === constants.CREDENTIAL_REMOVE_ALL_EVENT ) {
      dispatch(lock())
      dispatch({ type: actionTypes.CREDENTIAL_REMOVE_ALL, data, })
      dispatch(clearPrefetchQueue()) // Clear prefetch queue on full removal
      debouncedCredentialChangeHandler('credentialRemoveAll', dispatch);
    }

    // this runs when the 'far' event is run
    if ( data.type === constants.MEDALLION_DETECTION_CHANGED ) {
      // this is prep for profile photo on locked page
      //dispatch({ type: actionTypes.MEDALLION_DETECTION_CHANGED, data, })
      // this is the original pathway
      return dispatch({ type: actionTypes.MEDALLION_DETECTION_CHANGED, data, })
    }

    if ( data.type === constants.MEDALLION_NEAR_EVENT ) {
      /* for sweeps, a close-up medallion auth results in a sweepstakes enrollment provided the user is on the
       * registration page and no enrollment api call is currently being made */
      if (readyForSweepsEnrollment(state)) {
        logger.debug('session.actions.incomingData(): close up BLE read during sweeps enrollment')

        const uuid = addHyphens(data.data.uuid)
        const major = parseInt(data.data.major, 16)
        const minor = parseInt(data.data.minor, 16)
        const bleId = `${uuid}-${major}-${minor}`

        logger.debug(`session.actions.incomingData() bleId: ${bleId}`)

        config.enableSweeps ? dispatch(captureSweepsEnrollData('ble', bleId)) : null
      }

      // MEDALLION_NEAR_EVENT events are used for sweepstakes enrollment
      // and now for the glow animation

      dispatch({ type: actionTypes.MEDALLION_NEAR_EVENT, payload: data });

      return
    }

    dispatch({ type: actionTypes.INCOMING_DATA, data })

    const medallionId = getDeviceId(data.data)
    // ExtraGuestOnLockPage - should this filter out BLE only? RFID also sends AUTH_EVENT_TYPE but 'AUTH' is not a valid state for this
    const authState = data.type === constants.AUTH_EVENT_TYPE ? constants.AUTH : data.data.access

    dispatch({
      type: actionTypes.MEDALLION_EVENT,
      data: {
        medallionId,
        authType: data.type,
        authState,
      },
    })

    //Set a timeout for AUTH_EVENT_TYPE events. Delete the previous one if there was one.
    if ( data.type === constants.AUTH_EVENT_TYPE ) {
      // ExtraGuestOnLockPage
      /*
      // upon entering auth2, the timer to remove the "AUTH" for medallion[deviceId] (via SESSION_TIMEOUT) doesn't get added if there was already a medallion
      // auth in progress
      // why is this here though? i'm not sure
      if (atLeastOneActiveSession(state.session.medallions)) {
        return
      }
      */
      if (timers[medallionId]) {
        clearTimeout(timers[medallionId])
        delete timers[medallionId]
      }
      const timeout = config.medallionAuthenticationTimeout
      return timers[medallionId] = setTimeout(() => timeoutHandler(dispatch, data, timeout, getState), timeout)
    }

    if (readyForSweepsEnrollment(state)) {
      /* for sweeps, a nfc auth results in a sweepstakes enrollment provided the user is on the registration page
       * and no enrollment api call is currently being made */
      if (nfcAuthed(data)) {
        logger.debug(`session.action.incomingData() authed NFC tap received, data: ${JSON.stringify(data, null, 4)}`)
        config.enableSweeps ? dispatch(captureSweepsEnrollData('nfc', data.data.id)) : null
      }
    }

    //Always set a timeout for RFID cards events.
    if ( shouldSetTimeout(data) ) {
      const timeout = config.sessionTimeout
      if ( timers[medallionId] ) {
        clearTimeout(timers[medallionId])
        delete timers[medallionId]
      }
      timers[medallionId] = setTimeout(() => timeoutHandler(dispatch, data, timeout, getState), timeout)
      return
    }

    //Always set a timeout for authenticated medallions.
    if ( shouldSetAuthenticatedTimeout(data) ) {
      const timeout = config.medallionSessionTimeout
      if ( timers[medallionId] ) {
        clearTimeout(timers[medallionId])
        delete timers[medallionId]
      }
      timers[medallionId] = setTimeout(() => timeoutHandler(dispatch, data, timeout, getState), timeout)
      return
    }

    // If there is a timeout set for medallion, and we have authenticated; remove it.
    if (timers[medallionId] && data.data.deviceType === constants.MEDALLION_DEVICE && data.type === constants.ACCESS_EVENT_TYPE) { // ExtraGuestOnLockPage: && data.data.access === constants.ACCESS_GRANTED) {
      clearTimeout(timers[medallionId])
      delete timers[medallionId]
    }

    // If medallion leaves, remove it from the store.
    if ( data.type === constants.ACCESS_EVENT_TYPE && data.data.access === constants.MEDALLION_LEAVE ) {
      timeoutHandler(dispatch, data, undefined, getState)
    }
  }
}

export function sessionFinishedLoading() {
  return function (dispatch) {
    dispatch({ type: actionTypes.SESSION_FINISHED_LOADIND })
  }
}

export function lock() {
  return function (dispatch) {
    logger.debug(`session.actions - lock()`);
    Object.keys(timers).forEach((id) => {
      clearTimeout(timers[id])
      delete timers[id]
    })

    dispatch({ type: actionTypes.RESET_SESSION })
  }
}

export function atLeastOneActiveSession(medallions = {}) {
  const medallionIds = Object.keys(medallions)

  if ( !medallionIds.length ) {
    return false
  }

  return medallionIds.some((id) => {
    return (
      medallions[id] === constants.GRANTED ||
      medallions[id] === constants.ACCESS_GRANTED ||
      medallions[id] === constants.MEDALLION_ENTER
    )
  })
}

export function atLeastOneActiveSessionOrAuthenticating(medallions = {}) {
  const medallionIds = Object.keys(medallions)

  if ( !medallionIds.length ) {
    return false
  }

  //logger.debug(`atLeastOneActiveSessionOrAuthenticating: ${JSON.stringify(medallions, null, 2)}`)

  return medallionIds.every((id) => {
    return (
      medallions[id] === constants.ACCESS_GRANTED ||
      medallions[id] === constants.MEDALLION_ENTER ||
      medallions[id] === constants.AUTH ||
      medallions[id] === constants.DENIED ||
      medallions[id] === constants.ACCESS_DENIED
      //|| medallions[id] === void 0 // this is for the 'far' event, which has no access value but has a medallion entrry // this might have just been an artifact of the previous event.js script versions?
    )
  })
}

function timeoutHandler(dispatch, data, timer, getState) {
  if (!timer)
    logger.info(`timeoutHandler Event Data: ${ JSON.stringify(data) }`)
  else
    logger.info(`timeoutHandler SESSION_TIMEOUT fired after: ${ timer } \n\n Event Data: ${ JSON.stringify(data) }`)

  dispatch({ type: actionTypes.SESSION_TIMEOUT, data })

  const state = getState()

  if (Object.keys(state.session.medallions).length === 0) {
    // if no more auth medallions, sweeps play session is over, so reset data
    config.enableSweeps ? dispatch(resetSweepsSession()) : null
    dispatch({ type: actionTypes.NO_MEDALLIONS_NEAR, data });
  }
}

function shouldSetAuthenticatedTimeout(event) {
  const deviceType = get(event, 'data.deviceType', '')
  const hasAccess = get(event, 'data.access', false)
  const isMedallion = deviceType === constants.MEDALLION_DEVICE
  const isNotMedallionLeave = hasAccess !== constants.MEDALLION_LEAVE // ExtraGuestOnLockPage: && hasAccess !== constants.ACCESS_DENIED

  return hasAccess && isMedallion && isNotMedallionLeave
}

function shouldSetTimeout(event) {
  const deviceType = get(event, 'data.deviceType', '')

  return deviceType === constants.RFID_CARD_DEVICE
}

/*
 * Returns whether or not the user is currently attemping to enroll in sweepstakes.
 */
function readyForSweepsEnrollment(state) {
  return (
    state.sweepstakes.showEnrollModal &&
    state.sweepstakes.enrollmentPage === constants.SWEEPS_ENROLL_PAGES.ENROLLMENT &&
    !state.sweepstakes.enrollmentInFlight
  )
}

/*
 * Returns whether or not the user just authed through a medallion NFC read or a cruise card.
 */
function nfcAuthed(data) {
  return (
    data.data.deviceType === constants.RFID_CARD_DEVICE &&
    data.data.access === true
  )
}
