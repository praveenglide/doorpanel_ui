import initialState from './initialState'

import * as actionTypes from '../actions/actionTypes'

export default function lockscreen(state = initialState.lockscreen, action) {
  switch (action.type) {
    case actionTypes.FETCH_ATTRIBUTES_ERROR:
      return {
        ...state,
        isFetchAttributesError: action.data,
      }
    case actionTypes.MEDALLION_DETECTION_CHANGED:
      return {
        ...state,
        isMedallionDetectionAtMaxRange: action.data.data.maxThresholdActive,
      }
    default:
      return state
  }
}
