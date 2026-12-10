/*
Copyright notice:

Xevo Application Library
Copyright © 2017 Xevo Inc.
Patents Pending
All rights reserved.
This file contains confidential and proprietary information of Xevo Inc.
Unauthorized reproduction or distribution of this document is strictly prohibited.
Xevo Inc.
Website: www.xevo.com
Email: info@xevo.com
*/

import { getDeviceId } from './messageHelper'
import constants from './constants'
import logger from './logger'

const UUID_LENGTH = 36


export function credentialExists(credentials = [], deviceId = '') {
  return credentials.some(credential => {
    return getDeviceId(credential) === deviceId
  })
}

export function removeCredential(credentials = [], deviceId = '') {
  for (let i = 0; i < credentials.length; i++) {
    const itemId = getDeviceId(credentials[i])

    if (itemId === deviceId) {
      credentials.splice(i, 1)
      break
    }
  }

  return credentials
}

export function addInformationToCredential(credentials = [], deviceId = '', data = {}) {
  const newCredentials = []

  for (let i = 0; i < credentials.length; i++) {
    const itemId = getDeviceId(credentials[i])

    const { __proto__, constructor, prototype, ...safeCredential } = (credentials[i] || {})
    newCredentials.push(Object.assign({}, safeCredential))

    if (itemId === deviceId) {
      newCredentials[i].information = data

      if (newCredentials[i].manual) {
        delete newCredentials[i].manual
      }
    }
  }

  return newCredentials
}

export function getDataForDevice(credentials = [], deviceId = '') {
  return credentials.find(credential => getDeviceId(credential) === deviceId) || {}
}

export function getNamesFromDetectedMedallions(credentials = [], medallions = {}) {
  const ids = Object.keys(medallions)
  const names = [];

  if ( !ids.length ) {
    return ''
  }

  const detectedMedallions = ids.filter((id) => {
    return [
      constants.GRANTED,
      constants.AUTH,
      constants.ACCESS_GRANTED,
      constants.MEDALLION_ENTER,
    ].includes(medallions[id])
  })

  for (let i = 0; i < detectedMedallions.length; i++) {
    const data = getDataForDevice(credentials, detectedMedallions[i])

    if (data.information) {
      names.push(data.information['first-name']/*.toLowerCase()*/)
    }
  }

  return names.join(', ')
}

export function getUiidFromDetectedMedallions(credentials = [], medallions = {}) {
  const ids = Object.keys(medallions)
  const uiids = [];

  if ( !ids.length ) {
    return ''
  }

  // Get all medallions that are being auth'd OR are already auth'd
  const detectedMedallions = ids.filter((id) => {
    return medallions[id] || medallions[id] === constants.AUTH
  })

  for (let i = 0; i < detectedMedallions.length; i++) {
    const data = getDataForDevice(credentials, detectedMedallions[i])

    if (data.information && data.information['uiid']) {
      uiids.push(data.information['uiid'])
    }
  }

  return uiids
}

export function getDataFromDetectedMedallions(
  credentials = [],
  medallions = {},
  filterArray = [constants.GRANTED, constants.ACCESS_GRANTED, constants.MEDALLION_ENTER]
) {
  const ids = Object.keys(medallions)
  const data = [];

  if ( !ids.length ) {
    return data
  }
  
  logger.debug(`getDataFromDetectedMedallions: ${JSON.stringify(medallions)} ${JSON.stringify(filterArray)}`);

  const authorizedMedallions = ids.filter((id) => {
    if (!filterArray || !filterArray.length) return true
    return filterArray.includes(medallions[id])
  })

  for (let i = 0; i < authorizedMedallions.length; i++) {
    const item = getDataForDevice(credentials, authorizedMedallions[i])
    const keys = Object.keys(item)

    if (!keys.length) {
      item.medallionData = authorizedMedallions[i]
    }

    data.push(item)
  }

  return data
}

export function getDataFromAuthingMedallions(credentials = [], medallions = {}) {
  return getDataFromDetectedMedallions(credentials, medallions, [
    constants.GRANTED,
    constants.AUTH,
    constants.ACCESS_GRANTED,
    constants.MEDALLION_ENTER,
  ])
}

export function getDataFromDeniedMedallions(credentials = [], medallions = {}) {
  return getDataFromDetectedMedallions(credentials, medallions, [
    constants.ACCESS_DENIED,
  ])
}

export function getCredentialEventFromDeviceId(device = '') {
  if (!device || typeof device !== 'string') {
    return {}
  }

  const data = device.split('-')

  if (data) {
    return {
      data: {
        id: data[0],
        major: data[1],
        minor: data[2],
        deviceType: data[3],
        manual: true,
      }
    }
  }

  return {}
}

export function getCredentialsBasedOnAuthenticatedDevices(medallions = {}, credentials = []) {
  const keys = Object.keys(medallions)

  return keys.reduce((result, item) => {
    let credential = getCredentialEventFromDeviceId(item)

    if (credential && credential.data) {
      const deviceId = getDeviceId(credential.data)
      const isNew = !credentialExists(credentials, deviceId)

      if (isNew) {
        result.push(credential)
      }
    }

    return result
  }, [])
}

/**
 * Adds hyphens to uuid
 * XXXXXXXX-XXXX-XXXX-XXXX-XXXXXXXXXXXX
 *
 * @param {String} uuid
 */
export function addHyphens(uuid) {
  const trimmed = (uuid && uuid.trim()) || ''
  
  if ( trimmed.length === UUID_LENGTH ) {
    // already has hyphens?!
    return trimmed
  }
  
  return trimmed.replace(/(\w{8})(\w{4})(\w{4})(\w{4})(\w{12})/, "$1-$2-$3-$4-$5")
}
