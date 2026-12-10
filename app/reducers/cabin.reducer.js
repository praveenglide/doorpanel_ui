import get from 'lodash/get'
import logger from '../lib/logger'

import initialState from './initialState'

import * as actionTypes from '../actions/actionTypes'

export default function cabinReducer(state = initialState.cabin, action) {
  switch (action.type) {
    case actionTypes.XOS_DATA_LOADED:
      return {
        ...state,
        ...action.data,
      }
    case actionTypes.TOGGLE_STATEROOM_OCCUPANCY: {
      const user = {
        UserId: action.data.userId,
        inStateroom: action.data.inStateroom,
      }
      const occupancy = state.occupancy.slice(0).filter((item) => {
        return item.UserId !== user.UserId
      })

      occupancy.push(user)

      logger.debug(`[OCCUPANCY] TOGGLE_STATEROOM_OCCUPANCY user: ${JSON.stringify(user)} occupancy: ${JSON.stringify(occupancy)}`)

      return {
        ...state,
        occupancy,
      }
    }
    case actionTypes.REMOVE_USER_FROM_CABIN: {
      const uiid = action.data
      const cabinDetails = [ ...get(state, 'cabin-attributes-lst', []) ]
      const guests = [ ...get(cabinDetails, '[0].guests', []) ]
      const guestToRemove = guests.find(user => user.uiid === uiid)

      if (guestToRemove) {
        cabinDetails[0] = {
          ...cabinDetails[0],
          guests: guests.filter(user => user.uiid !== guestToRemove.uiid)
        }

        return {
          ...state,
          'cabin-attributes-lst': cabinDetails
        }
      }

      logger.warn(`User ${uiid} was not found when trying to remove it from the cabin`)
      return state
    }
    default:
      return state
  }
}
