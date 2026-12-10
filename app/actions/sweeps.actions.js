import logger from '../lib/logger'
import config from 'exm-config'
import constants, { SWEEPS_ERRORS, SWEEPS_RESPONSE_VALUES } from '../lib/constants'
import sweepsService from '../services/sweepsService'
import * as actionTypes from './actionTypes'
import * as sweepsHelper from '../lib/sweepsHelper'
import { serializeError } from 'serialize-error'

function sweepsEnabled(enabled) {
  return {
    type: actionTypes.SWEEPS_ENABLED,
    data: enabled
  }
}

export function showSweepsEnrollModal(show) {
  return {
    type: actionTypes.SWEEPS_ENROLL_SHOW_MODAL,
    data: show
  }
}

function sweepsCallingEnrollment() {
  return {
    type: actionTypes.SWEEPS_ENROLL_API_IN_FLIGHT,
    data: null
  }
}

function sweepsEnrolled(res) {
  return {
    type: actionTypes.SWEEPS_ENROLL_SUCCESS,
    data: res
  }
}

function sweepsEnrollFailure(res) {
  return {
    type: actionTypes.SWEEPS_ENROLL_FAILURE,
    data: res
  }
}

function sweepsEnrollError(res) {
  return {
    type: actionTypes.SWEEPS_ENROLL_ERROR,
    data: res
  }
}

function showSweepsAutoEnrolledForPremierModal() {
  return {
    type: actionTypes.SWEEPS_AUTO_ENROLL_PREMIER
  }
}

function sweepsStartPlay(medallionId) {
  return {
    type: actionTypes.SWEEPS_PLAY_START,
    data: medallionId,
  }
}

function playSweepsWin(playResult) {
  return {
    type: actionTypes.SWEEPS_PLAY_WIN,
    data: playResult
  }
}

function setPlayResults(res) {
  return {
    type: actionTypes.SWEEPS_PLAY_SET_RESULT,
    data: res
  }
}

function playSweepsError() {
  return {
    type: actionTypes.SWEEPS_PLAY_ERROR
  }
}

export function showSweepsWinModal(show) {
  return {
    type: actionTypes.SWEEPS_PLAY_SHOW_WIN_MODAL,
    data: show
  }
}

export function changeSweepsFtue(page) {
  return {
    type: actionTypes.SWEEPS_ENROLL_FTUE_PAGE,
    data: page
  }
}

export function captureSweepsEnrollData(deviceType, deviceId) {
  return {
    type: actionTypes.SWEEPS_ENROLL_CAPTURE_DATA,
    data: {
      deviceType,
      deviceId
    }
  }
}

export function showSweepsInfoModal(show) {
  return {
    type: actionTypes.SWEEPS_PLAY_SHOW_INFO_MODAL,
    data: show
  }
}

export function updateSweepsPlayState(state) {
  return {
    type: actionTypes.SWEEPS_UPDATE_PLAY_STATE,
    data: state
  }
}

export function resetSweepsSession() {
  return {
    type: actionTypes.SWEEPS_SESSION_RESET
  }
}


export function getSweepsStatus() {
  return dispatch => {
    return sweepsService.getSweepsStatus()
      .then(res => {
        logger.debug(`sweeps: sweeps.action.getSweepsStatus() result: ${JSON.stringify(res, null, 4)}`)

        if (res && res.Response === SWEEPS_RESPONSE_VALUES.SUCCESS && res.Payload) {
          logger.debug(`sweeps: setting sweeps enabled to ${!res.Payload.IsDisabledAndHidden}`)
          dispatch(sweepsEnabled(!res.Payload.IsDisabledAndHidden))
        }
        else {
          logger.error(`sweeps: disabling sweepstakes due to issue with server response: ${JSON.stringify(res, null, 4)}`)
          dispatch(sweepsEnabled(false))
        }
      })
      .catch(err => {
        logger.error(`sweeps: disabling sweepstakes due to error contacting server ${err}`)
        //logger.error(err)
        dispatch(sweepsEnabled(false))
      })
  }
}


export function enrollInSweeps(cabinNumber, deviceType, deviceId) {
  logger.info(`sweeps: sweeps.action.enrollInSweeps() cabinNumber: ${cabinNumber}, deviceType: ${deviceType}, deviceId: ${deviceId}`)

  return (dispatch, getState) => {
    const state = getState()

    if (!state.sweepstakes.enrollmentInFlight) {
      // clear results out first
      dispatch(sweepsCallingEnrollment())
      
      return sweepsService.postSweepsEnroll(cabinNumber, deviceType, deviceId)
        .then((res) => {
          logger.info(`sweeps: sweeps.action.enrollInSweeps() enrollment result: ${JSON.stringify(res, null, 4)}`)

          if (res && res.Response === SWEEPS_RESPONSE_VALUES.SUCCESS) {
            handleEnrollSuccess(res, dispatch)
          }
          else {
            handleEnrollFailure(res, dispatch)
          }
        })
        .catch((error) => {
          handleEnrollError(error, dispatch)
        })
    }
    else {
      logger.info('sweeps: sweeps.action.enrollInSweeps(), not enrolling because call to service currently in flight')
    }
  }
}


export function playSweepstakes(cabinNumber, medallionId) {
  logger.info(`sweeps: sweeps.action.playSweepstakes() cabinNumber: ${cabinNumber}, medallionId: ${medallionId}`)

  return (dispatch, getState) => {
    // clear any prior results out first
    dispatch(sweepsStartPlay(medallionId))

    return sweepsService.postSweepsPlay(cabinNumber, medallionId)
      .catch((error) => {
        // this is a service error (e.g. http 500)
        handlePlayError(error, dispatch)
      })
      .then((res) => {
        logger.info(`sweeps: sweeps.action.playSweepstakes() play result for medallion ${medallionId}: ${JSON.stringify(res, null, 4)}`)

        if(res && res.Response === SWEEPS_RESPONSE_VALUES.SUCCESS) {
          // normal scenario, player either won or lost
          handlePlay(res, dispatch)
        }
        else {
          // this is a special condition, e.g. the casino is closed
          handlePlaySpecial(res, dispatch, getState)
        }
      });
  }
}


export const fetchSweepsIsOptedIn = () => (dispatch, getState) => {
  logger.debug(`fetchSweepsIsOptedIn`);
  const cabinNumber = config.roomId;
  return sweepsService.getSweepsEnroll(cabinNumber).then((res) => {
    logger.debug(`fetchSweepsIsOptedIn complete`);
    const isOptedIn = res && res.Payload && res.Payload.IsOptedIn;
    dispatch({ type: actionTypes.SWEEPS_GET_ENROLLED, data: isOptedIn });
  });
}


function handleEnrollSuccess(res, dispatch) {
  logger.debug('sweeps: handleEnrollSuccess')
  dispatch(sweepsEnrolled(res))
}


function handleEnrollFailure(res, dispatch) {
  logger.warn(`sweeps: sweeps.action.handleEnrollFailure() res: ${JSON.stringify(res)}`)
  dispatch(sweepsEnrollFailure(res))
}


function handleEnrollError(error, dispatch) {
  logger.error('sweeps: sweeps.action.handleEnrollError() error:', serializeError(error))
  dispatch(sweepsEnrollError(genServiceError(error)))
}


function handlePlay(res, dispatch) {
  if (sweepsHelper.isSweepsWinRes(res)) {
    logger.debug(`sweeps: sweeps.action.handlePlay() win!`)

    // wait a few seconds before taking over the screen with the sweepstakes win page
    setTimeout(() => {
      dispatch(playSweepsWin(res))
    }, 1500)
  }
  else {
    logger.debug('sweeps: sweeps.action.handlePlay() lose...')
    dispatch(setPlayResults(res))
  }
}


function handlePlaySpecial(res, dispatch, getState) {
  if (sweepsHelper.isSweepsResSpecialCode(res, SWEEPS_ERRORS.ROOM_NOT_ENROLLED) ||
      sweepsHelper.isSweepsResSpecialCode(res, SWEEPS_ERRORS.CASINO_CLOSED) ||
      sweepsHelper.isSweepsResSpecialCode(res, SWEEPS_ERRORS.SWEEPSTAKES_PAUSED) ||
      sweepsHelper.isSweepsResSpecialCode(res, SWEEPS_ERRORS.SWEEPSTAKES_DISABLED)) {
    // these are special play conditions we can handle by showing the user more info
    logger.info(`sweeps: sweeps.action.handlePlaySpecial() response ${res.Response}, code: ${res.Payload.Code}`)
    dispatch(setPlayResults(res))
  }
  else if (sweepsHelper.isSweepsResSpecialCode(res, SWEEPS_ERRORS.UNDERAGE_GUEST)) {
    /* if this guest is underage, we ignore them and try the next one in the queue. We set the playQueue state to
     * INVALID_PLAYER in order to move to the next player, but we don't set state.requestResults */
    logger.info('sweeps: under age player, going to try next guest')
    dispatch(updateSweepsPlayState(constants.SWEEPS_PLAY_STATES.INVALID_PLAYER))
    const state = getState()
    const next = sweepsHelper.getPlayQueueTop(state.sweepstakes.playQueue)

    if (next) {
      dispatch(updateSweepsPlayState(constants.SWEEPS_PLAY_STATES.REQUEST_IN_FLIGHT))
      dispatch(playSweepstakes(config.roomId, next.medallionId))
    }
  }
  else if (sweepsHelper.isSweepsResSpecialCode(res, SWEEPS_ERRORS.AUTO_ENROLLED_PREMIER)) {
    // this is a premier room, and it was just auto-enrolled (should only happen the first time)
    logger.info('sweeps: premier auto-enroll')
    dispatch(updateSweepsPlayState(constants.SWEEPS_PLAY_STATES.PLAYED))
    dispatch(showSweepsAutoEnrolledForPremierModal())
  }
  else {
    // any other special condition is considered an error
    logger.error('sweeps: sweeps.action.handlePlaySpecial() result:', serializeError(res))
    dispatch(setPlayResults(res))
  }
}


function handlePlayError(error, dispatch) {
  logger.error('sweeps: sweeps.action.handlePlayError() error:', serializeError(error))
  dispatch(playSweepsError())
}


// creates an object with the same interface as the objects normally returned from server
function genServiceError(error) {
  return {
    Response: SWEEPS_RESPONSE_VALUES.ERROR,
    Payload: {
      Code: SWEEPS_ERRORS.SERVICE_ERROR,
      Message: error
    }
  }
}