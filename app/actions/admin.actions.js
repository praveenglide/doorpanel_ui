import * as actionTypes from './actionTypes'

export function enableAdminMode() {
  return {
    type: actionTypes.ENABLE_ADMIN_MODE,
  }
}

export function disableAdminMode() {
  return {
    type: actionTypes.DISABLE_ADMIN_MODE,
  }
}
