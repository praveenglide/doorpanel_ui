import * as actionTypes from '../actions/actionTypes'
import initialState from './initialState'
import { getDeviceId } from '../lib/messageHelper'
import { credentialExists, removeCredential, addInformationToCredential } from '../lib/credentialsHelper'

export default function credentialsReducer(state = initialState.credentials, action) {
  switch (action.type) {
    case actionTypes.CREDENTIAL_ADD: {
      const { __proto__, constructor, prototype, ...safeData } = (action.data.data || {});
      const data = Object.assign({}, safeData)
      const deviceId = getDeviceId(data)
      const credentials = state.slice(0)
      const isCredentialStored = credentialExists(credentials, deviceId)

      if (!isCredentialStored) {
        data.information = null
        credentials.push(data)
      }

      return credentials
    }
    case actionTypes.CREDENTIAL_ADD_DATA: {
      const deviceId = getDeviceId(action.device)
      const credentialsCloned = state.slice(0)
      const credentials = addInformationToCredential(credentialsCloned, deviceId, action.data)
      
      return credentials
    }
    case actionTypes.CREDENTIAL_REMOVE: {
      const deviceId = getDeviceId(action.data.data)
      const credentialsCloned = state.slice(0)
      const credentials = removeCredential(credentialsCloned, deviceId)

      return credentials
    }
    case actionTypes.CREDENTIAL_REMOVE_ALL: {
      return []
    }
    default:
      return state
  }
}
