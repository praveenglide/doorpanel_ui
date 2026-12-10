import * as actionTypes from './actionTypes'

export function fetchAttributesError(info) {
  return {
    type: actionTypes.FETCH_ATTRIBUTES_ERROR,
    data: info,
  }
}
