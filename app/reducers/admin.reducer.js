import moment from 'moment'
import config from 'exm-config'

import initialState from './initialState'
import * as actionTypes from '../actions/actionTypes'

export default function adminReducer(state = initialState.admin, action) {
  switch (action.type) {
    case 'APPEND_LOGS':
      const newLogs = [...state.logs, ...action.payload].splice(-1 * config.logBufferSize)
      //console.log(newLogs.length, config.logBufferSize)
      return {
        ...state,
        logs: newLogs,
      }
    case actionTypes.DISABLE_ADMIN_MODE:
      return {
        ...state,
        adminMode: false,
      }
    case actionTypes.ENABLE_ADMIN_MODE:
      return {
        ...state,
        adminMode: true,
      }
    default:
      return state
  }
}
