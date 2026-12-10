import * as actionTypes from '../actions/actionTypes'
import initialState from './initialState'
import { ACCESS_GRANTED, AUTH, RFID_CARD_DEVICE } from '../lib/constants'
import { getDeviceId } from '../lib/messageHelper'
import logger from '../lib/logger'

export default function sessionReducer(state = initialState.session, action) {
  switch (action.type) {
    case actionTypes.INCOMING_DATA: {
      //logger.debug(`INCOMING_DATA ${JSON.stringify(action)}`);
      const { data } = action.data

      // Storing this variable in redux if RFID access has been granted to prevent race condition when
      // multiple auth attempts are being made
      const rfidAccessGranted = state.rfidAccessGranted ? true : (data.deviceType === RFID_CARD_DEVICE && data.access === true)

      return {
        ...state,
        incomingData: JSON.parse(JSON.stringify(action.data)),
        rfidAccessGranted,
      }
    }
    case actionTypes.MEDALLION_EVENT: {
      //logger.debug(`MEDALLION_EVENT ${JSON.stringify(action)} ${JSON.stringify(state.medallions)}`);
      // ExtraGuestOnLockPage
      const currentAuthState = state.medallions[action.data.medallionId]
      const newAuthState = action.data.authState
      const keepAuthState = currentAuthState === ACCESS_GRANTED && newAuthState === AUTH

      return {
        ...state,
        medallions: {
          ...state.medallions,
          [action.data.medallionId]: keepAuthState ? currentAuthState : action.data.authState,
          //[action.data.medallionId]: action.data.authState,
        },
      }
    }
    case actionTypes.RESET_SESSION:
      logger.debug(`RESET_SESSION`);
      return {
        ...initialState.session,
      }
    case actionTypes.SESSION_FINISHED_LOADIND:
      return {
        ...state,
        loaded: true,
      }
    case actionTypes.SESSION_TIMEOUT: {
      const deviceId = getDeviceId(action.data.data)
      const { medallions } = state
      const { [deviceId]: removedDeviceIdStatus, ...newMedallions } = medallions
      const rfidIndex = Object.keys(medallions).findIndex((el) => el.indexOf(RFID_CARD_DEVICE) > -1)
      //let's do rfidReset = true if one of the medallions was RFID
      const rfidReset = rfidIndex !== -1
      logger.debug(`SESSION_TIMEOUT ${JSON.stringify(action)}, ${deviceId}, ${JSON.stringify(medallions)}, ${JSON.stringify(newMedallions)}, ${rfidReset}`);
      return {
        ...state,
        medallions: newMedallions,
        rfidReset,
      }
    }
    case actionTypes.MEDALLION_NEAR_EVENT:
      logger.debug('MEDALLION_NEAR_EVENT');
      return {
        ...state,
        medallionNear: true,
      };
    case actionTypes.NO_MEDALLIONS_NEAR:
      logger.debug('NO_MEDALLIONS_NEAR');
      return {
        ...state,
        medallionNear: false,
      };
    default:
      return state
  }
}
