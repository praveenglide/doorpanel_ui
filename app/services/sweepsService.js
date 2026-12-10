import { axiosInstance, processAxios } from './httpRequest'
import config from 'exm-config'
import logger from '../lib/logger'
import { addHyphens } from '../lib/credentialsHelper'
import { MEDALLION_DEVICE, RFID_CARD_DEVICE, SWEEPS_SERVICE_TOKEN } from '../lib/constants'


export default class sweepsService {
  static getSweepsStatus() {
    const headers = sweepsService.getHeaders()

    const options = {
      url: `${config.sweepsHost}/api/sweepstakes/status`,
      method: 'GET',
      headers
    }

    logger.info('sweeps: sweepsService.getSweepsStatus():', JSON.stringify(options, null, 4))
    return axiosInstance.request(options).then(processAxios);
  }

  static postSweepsEnroll(cabinNumber, deviceType, deviceId) {
    logger.debug(`sweeps: sweepsService.postSweepsEnroll() cabinNumber: ${cabinNumber}, deviceType: ${deviceType}, deviceId: ${deviceId}`)

    const headers = sweepsService.getHeaders()

    const body = {
      ActionName: 'OptIn',
      CabinNumber: cabinNumber,
      Identifier: deviceType,
      MedallionId: deviceId
    }

    const options = {
      url: `${config.sweepsHost}/api/sweepstakes/optin`,
      method: 'POST',
      headers,
      //body: JSON.stringify(body),
      data: body,
      json: false
    }

    logger.debug(`sweeps: sweepsService.postSweepsEnroll(): ${JSON.stringify(options, null, 4)}`)
    return axiosInstance.request(options).then(processAxios);
  }

  static getSweepsEnroll(cabinNumber) {
    logger.debug(`sweeps: sweepsService.getSweepsEnroll() cabinNumber: ${cabinNumber}`)

    const headers = sweepsService.getHeaders()

    const options = {
      url: `${config.sweepsHost}/api/sweepstakes/roomstatus/${cabinNumber}`,
      method: 'GET',
      headers,
      json: false
    }

    logger.debug(`sweeps: sweepsService.getSweepsEnroll(): ${JSON.stringify(options, null, 4)}`)
    return axiosInstance.request(options).then(processAxios);
  }

  static postSweepsPlay(cabinNumber, medallionId) {
    logger.debug(`sweeps: sweepsService.postSweepsPlay() cabinNumber: ${cabinNumber}, medallionId: ${medallionId}`)

    const medallionParser = new MedallionParser()
    const data = medallionParser.parse(medallionId)

    const headers = sweepsService.getHeaders()

    const body = {
      ActionName: 'OpenDoor',
      CabinNumber: cabinNumber,
      Identifier: sweepsService.getServiceIdentifier(data),
      MedallionId: sweepsService.getMedallionId(data)
    }

    const options = {
      url: `${config.sweepsHost}/api/sweepstakes/opendoor`,
      method: 'POST',
      headers,
      //body: JSON.stringify(body),
      data: body,
      json: false
    }

    logger.info('sweeps: sweepsService.postSweepsPlay():', JSON.stringify(options, null, 4))
    return axiosInstance.request(options).then(processAxios);
  }

  static getHeaders() {
    return {
      Accept: 'application/json',
      'Cache-Control': 'no-cache',
      'Content-Type': 'application/json',
      restToken: SWEEPS_SERVICE_TOKEN
    }
  }

  static getServiceIdentifier(data) {
    switch(data.type) {
      case MEDALLION_DEVICE:
        return 'ble'
  
      case RFID_CARD_DEVICE:
        return 'nfc'
  
      default:
        logger.error(`sweeps: sweepsService.getServiceIdentifier(): unknown medallion identifer type: ${data?.type}`)
        break
    }
  }

  static getMedallionId(data) {
    switch(data.type) {
      case MEDALLION_DEVICE:
        return data.ble.bleId
    
      case RFID_CARD_DEVICE:
        return data.rfid
    
      default:
        logger.error(`sweeps: sweepsService.getMedallionId(): unknown medallion identifer type: ${data?.type}`)
        break
    }
  }
}

class MedallionParser {
  constructor() {
  }

  parse(rawMedallionId) {
    const parts = rawMedallionId.split('-')
    const type = parts[3]
  
    const data = {
        type
    };
  
    if (type === MEDALLION_DEVICE) {
      const uuid = addHyphens(parts[0])
      const major = parseInt(parts[1], 16)
      const minor = parseInt(parts[2], 16)
  
      data.ble = {
        uuid,
        major,
        minor,
        bleId: `${uuid}-${major}-${minor}`
      }
    }
    else if (type === RFID_CARD_DEVICE) {
      data.rfid = parts[0]
    }

    return data
  }
}
