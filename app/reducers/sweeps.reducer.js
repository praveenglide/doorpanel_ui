import initialState from './initialState'
import * as actionTypes from '../actions/actionTypes'
import constants, { SWEEPS_ENROLL_PAGES, SWEEPS_ERRORS, ACCESS_EVENT_TYPE, ACCESS_GRANTED } from '../lib/constants'
import * as sweepsHelper from '../lib/sweepsHelper'
import logger from '../lib/logger'

export default function sweepsReducer(state = initialState.sweepstakes, action) {
  switch (action.type) {
    case actionTypes.SWEEPS_ENABLED:
      //logger.debug(`sweeps: sweeps.reducer, SWEEPS_ENABLED: ${action.data}`)
      return {
        ...state,
        //enabled: true,
        enabled: action.data,
      }
    case actionTypes.SWEEPS_ENROLL_FTUE_PAGE:
      //logger.debug('sweeps: sweeps.reducer, SWEEPS_ENROLL_FTUE_PAGE')
      return {
        ...state,
        enrollmentPage: action.data
      }
    case actionTypes.SWEEPS_ENROLL_API_IN_FLIGHT:
      //logger.debug('sweeps: sweeps.reducer, SWEEPS_ENROLL_API_IN_FLIGHT')
      return {
        ...state,
        enrollmentInFlight: true,
        enrollmentPage: SWEEPS_ENROLL_PAGES.ENROLL_IN_PROGRESS,
        enrollResult: null
      }
    case actionTypes.SWEEPS_ENROLL_SHOW_MODAL:
      //logger.debug('sweeps: sweeps.reducer, SWEEPS_ENROLL_SHOW_MODAL')
      return {
        ...state,
        showEnrollModal: action.data
      }
    case actionTypes.SWEEPS_PLAY_START:
      //logger.debug('sweeps: sweeps.reducer, SWEEPS_PLAY_START')
      return {
        ...state,
        playResult: null,
        enrollResult: null,
        currentPlayMedallionId: action.data,
      }  
    case actionTypes.SWEEPS_PLAY_SHOW_WIN_MODAL:
      //logger.debug('sweeps: sweeps.reducer, SWEEPS_PLAY_SHOW_WIN_MODAL')
      return {
        ...state,
        showWinModal: action.data
      }
    case actionTypes.SWEEPS_ENROLL_SUCCESS:
      //logger.debug('sweeps: sweeps.reducer, SWEEPS_ENROLL_SUCCESS')
      return {
        ...state,
        enrollmentInFlight: false,
        enrollmentPage: SWEEPS_ENROLL_PAGES.COMPLETE,
        enrollResult: action.data
      }
    case actionTypes.SWEEPS_ENROLL_CAPTURE_DATA:
      //logger.debug('sweeps: sweeps.reducer, SWEEPS_ENROLL_CAPTURE_DATA')
      return {
        ...state,
        enrollmentPage: constants.SWEEPS_ENROLL_PAGES.CONFIRMATION,
        enrollmentDevice: {
          type: action.data.deviceType,
          id: action.data.deviceId
        }
      }
    case actionTypes.SWEEPS_ENROLL_FAILURE:
      //logger.debug('sweeps: sweeps.reducer, SWEEPS_ENROLL_FAILURE')
      const res = action.data
      let ftuePage
      if (sweepsHelper.isSweepsResSpecialCode(res, SWEEPS_ERRORS.UNDERAGE_GUEST)) {
        ftuePage = SWEEPS_ENROLL_PAGES.UNDERAGE
      } else if (sweepsHelper.isSweepsResSpecialCode(res, SWEEPS_ERRORS.CASINO_CLOSED)) {
        ftuePage = SWEEPS_ENROLL_PAGES.CASINO_CLOSED
      } else if (sweepsHelper.isSweepsResSpecialCode(res, SWEEPS_ERRORS.SWEEPSTAKES_PAUSED) ||
               sweepsHelper.isSweepsResSpecialCode(res, SWEEPS_ERRORS.SWEEPSTAKES_DISABLED)) {
        ftuePage = SWEEPS_ENROLL_PAGES.SWEEPS_DISABLED
      } else {
        ftuePage = SWEEPS_ENROLL_PAGES.ERROR
      }
      return {
        ...state,
        enrollResult: res,
        enrollmentPage: ftuePage,
        enrollmentInFlight: false
      }
    case actionTypes.SWEEPS_ENROLL_ERROR:
      //logger.debug('sweeps: sweeps.reducer, SWEEPS_ENROLL_ERROR')
      return {
        ...state,
        enrollResult: action.data.res,
        enrollmentPage: SWEEPS_ENROLL_PAGES.ERROR,
        enrollmentInFlight: false
      }
    case actionTypes.SWEEPS_AUTO_ENROLL_PREMIER:
      //logger.debug('sweeps: sweeps.reducer, SWEEPS_AUTO_ENROLL_PREMIER')
      return {
        ...state,
        showEnrollModal: true,
        enrollmentPage: SWEEPS_ENROLL_PAGES.COMPLETE
      }
    case actionTypes.MEDALLION_EVENT: {
      //logger.debug('sweeps: sweeps.reducer, MEDALLION_EVENT')
      const playQueue = [...state.playQueue]
      const data = action.data
      if (state.enabled && data.authType === ACCESS_EVENT_TYPE && data.authState === ACCESS_GRANTED) {
        const inList = playQueue.find(r => r.medallionId === data.medallionId)
        const sessionDone = sweepsHelper.sweepsSessionDone(state.playQueue)
        if (!sessionDone && !inList) {
          logger.info(`sweeps: adding medallion ${data.medallionId} to play queue`)
          // if medallion has authed, add it to the play results list -- each guest plays sweeps one time per auth session
          playQueue.push({
            medallionId: data.medallionId,
            state: constants.SWEEPS_PLAY_STATES.READY,
            response: null
          })
          logger.debug(`sweeps: ${JSON.stringify(playQueue, null, 4)}`)
        } else {
          if (sessionDone) {
            logger.info(`sweeps: not adding medallion ${data.medallionId} to play queue because play session is over`)
          }
        }
      }
      return {
        ...state,
        playQueue
      }
    }
    case actionTypes.SWEEPS_UPDATE_PLAY_STATE: {
      logger.debug('sweeps: sweeps.reducer, SWEEPS_UPDATE_PLAY_STATE')
      return {
        ...state,
        playQueue: updatePlayState(state.playQueue, action.data)
      }
    }
    case actionTypes.SWEEPS_PLAY_WIN:
      logger.debug('sweeps: sweeps.reducer, SWEEPS_PLAY_WIN')
      return {
        ...state,
        playQueue: updatePlayState(state.playQueue, constants.SWEEPS_PLAY_STATES.PLAYED),
        playResult: action.data,
        showWinModal: true
      }
    case actionTypes.SWEEPS_PLAY_ERROR:
      logger.debug('sweeps: sweeps.reducer, SWEEPS_PLAY_ERROR')
      return {
        ...state,
        playQueue: updatePlayState(state.playQueue, constants.SWEEPS_PLAY_STATES.PLAYED)
      }
    case actionTypes.SWEEPS_PLAY_SET_RESULT:
      logger.debug('sweeps: sweeps.reducer, SWEEPS_PLAY_SET_RESULT '+JSON.stringify(action.data))
      let playMessage = (action.data && action.data && action.data.Payload && action.data.Payload.Message || "");
      console.log('playMessage', playMessage);
      if (
        playMessage.includes("Let's Play Again in") ||
        playMessage.includes("Let’s Play Again in") ||
        playMessage.includes("Let’s Play Again Later!")
      ) {
        playMessage = 'sweeps_lets_play_again_later'
      }
      if (
        playMessage.includes("It's too soon, try again later!") ||
        playMessage.includes("It’s too soon, try again later!") ||
        playMessage.includes("Better luck next time!")
      ) {
        playMessage = 'sweeps_better_luck_next_time'
      }
      if (playMessage.includes("Game Closed For Now")) {
        playMessage = 'sweeps_game_closed_for_now' // ?
      }
      return {
        ...state,
        playQueue: updatePlayState(state.playQueue, constants.SWEEPS_PLAY_STATES.PLAYED),
        playResult: action.data,
        playMessage,
      }
    case actionTypes.SWEEPS_PLAY_SHOW_INFO_MODAL:
      logger.debug('sweeps: sweeps.reducer, SWEEPS_PLAY_SHOW_INFO_MODAL')
      return {
        ...state,
        showInfoModal: action.data
      }
    case actionTypes.SWEEPS_SESSION_RESET:
      logger.debug('sweeps: sweeps.reducer, SWEEPS_SESSION_RESET')
      return {
        ...state,
        playQueue: [],
        //currentPlayMedallionId: null, // this gets cleared a bit too early, so we aren't doing a clear, and only doing a set
      }
    case actionTypes.SWEEPS_GET_ENROLLED:
      logger.debug('sweeps: sweeps.reducer, SWEEPS_GET_ENROLLED')
      return {
        ...state,
        isOptedIn: action.data,
      }
    default:
     return state
  }
}

/*
  * Update the play state of the current play in the playQueue.
  */
function updatePlayState(playQueue, playState) {
  logger.debug(`sweeps: updatePlayState, ${JSON.stringify(playQueue, null, 4)}`)
  let foundFirst = false
  const queueCopy = playQueue.map(play => {
    if (sweepsHelper.isCurrentPlay(play) && !foundFirst) {
      const playCopy = {
        ...play,
        state: playState
      }
      logger.info(`sweeps: updating state of top playQueue item ${JSON.stringify(playCopy, null, 4)}`)
      // only update the first applicable item in the queue
      foundFirst = true
      return playCopy
    } else {
      return play
    }
  })
  return queueCopy
}
