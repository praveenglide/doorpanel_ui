import logger from 'exm-logger'

import constants from '../lib/constants'

import * as actionTypes from './actionTypes'

import { getCredentialsBasedOnAuthenticatedDevices } from '../lib/credentialsHelper'

import XosService from '../services/xosService'
import { queueCredentialsForPrefetch, processPrefetchQueue } from './prefetch.actions'

export function medallionGuestInfo(deviceInformation = null) {
  return function (dispatch, getState) {
    const state = getState()
    const medallion = deviceInformation || state.session.incomingData.data

    if ( !medallion || medallion.id === constants.UNKNOWN_DEVICE_ID) {
      dispatch({ type: actionTypes.MEDALLION_GUEST_INFO, data: {}, })
      return Promise.reject({ message: 'No device data provided on event.', data: medallion })
    }

    let uiid = '';

    return XosService.fetchMedallionInformation(medallion)
      .then((response) => {
        uiid = response['user-id']
        return XosService.fetchPersonalDetails(uiid)
      })
      .then((data) => {
        dispatch({
          type: actionTypes.MEDALLION_GUEST_INFO,
          data,
        })

        const dataWithUiid = {
          ...data,
          uiid
        }

        //NOTE: leaving it commented for now in case comes back
        // dispatch({
        //   type: actionTypes.ADD_USER_TO_CABIN,
        //   data: dataWithUiid,
        // })

        dispatch({
          type: actionTypes.CREDENTIAL_ADD_DATA,
          device: medallion,
          data: dataWithUiid,
        })

        // Trigger prefetch for updated credentials
        dispatch(queueCredentialsForPrefetch(state.credentials))
        dispatch(processPrefetchQueue())

        return Promise.resolve()
      })
      .catch((error) => {
        logger.warn('Failed to get medallion details.', error)
        //return Promise.reject(error)
      })
  }
}

export function populateEmptyCredentials(medallions = null) {
  return function (dispatch, getState) {
    const state = getState()

    if (!medallions || !Object.keys(medallions).length) {
      return Promise.reject({ message: 'No medallion data provided to populate credential.' })
    }

    const credentials = getCredentialsBasedOnAuthenticatedDevices(medallions, state.credentials)

    // Dispatch all CREDENTIAL_ADD actions
    credentials.forEach((data) => {
      dispatch({ type: actionTypes.CREDENTIAL_ADD, data, })
    })

    // After all credentials are added, trigger prefetch
    const updatedState = getState()
    dispatch(queueCredentialsForPrefetch(updatedState.credentials))
    dispatch(processPrefetchQueue())

    return Promise.resolve()
  }
}
