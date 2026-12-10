import initialState from './initialState'

import * as actionTypes from '../actions/actionTypes'

export default function medallion(state = initialState.medallion, action) {
  switch (action.type) {
    case actionTypes.MEDALLION_GUEST_INFO:
      return {
        ...state,
        guestInfo: action.data,
      }
    default:
      return state
  }
}
