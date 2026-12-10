import config from 'exm-config'
import { get } from 'lodash'

import logger from '../lib/logger'
import { axiosInstance, processAxios, authToken } from './httpRequest'
import { MEDALLION_DEVICE, GUEST_CHECKED_IN } from '../lib/constants'
import { addHyphens } from '../lib/credentialsHelper'

import MockCabin from './mocks/get-cabin.json'
import MockMedallionInfo from './mocks/medallion-info.json'
import MockPersonalDetails from './mocks/personal-details.json'

export default class xosService {
  static generateDate() {
    const time = new Date()
    return encodeURIComponent(new Date().toISOString().split('.')[0])
  }

  static fetchCabinDescription() {
    const headers = {
      'authorization': authToken,
      //'authorization': 'Bearer badtoken',
      'content-type': 'application/json',
      'x-xos-device-id': config.deviceId,
      'x-xos-platform': 'doorlock',
    }
      // dnd/service now flags can be out of date (max-age 720) without ?date=
    const url = `${config.xosHost}/venues/${config.propertyCode}/doors/${config.roomId}/cabindescription?cachebuster=${encodeURIComponent(new Date().toISOString())}`// needs to be full iso string to get correct DND/ServiceNow flags
    const options = {
      // accommodation service needs to be updated to use shipTime instead of GMT
      url,
      method: 'GET',
      headers: headers,
    }
    if (config.forceMockData) {
      return Promise.resolve(MockCabin)
    }
    return axiosInstance.request(options).then(processAxios).then(res => {
      logger.debug(`cabindescription response url: ${url} payload: ${JSON.stringify(res, null, 2)}`)
      const cabinAttributes = get(res, '[cabin-attributes-lst][0]', {})
      const guests = get(cabinAttributes, 'guests', [])
      const logGuests = guests.reduce((collector, obj) => {
        const miniObj = {
          'first-name': obj['first-name'],
          'last-name': obj['last-name'],
          'check-in-status': obj['check-in-status']
        }
        return [
          ...collector,
          miniObj,
        ]
      }, []);
      logger.debug(`cabinDescription guests: ${JSON.stringify(logGuests, null, 2)}`)
      const guestsCheckedIn = config.showAllUsers ? guests : guests.filter(guest => {
        const checkInStatus = get(guest, '[check-in-status]', '');
        return checkInStatus.toLowerCase() === GUEST_CHECKED_IN
      })

      //returning only the guests that are checked in.
      return Promise.resolve({
        ...res,
        'cabin-attributes-lst': [{
          ...cabinAttributes,
          guests: guestsCheckedIn
        }]
      })
    })
  }

  static postCabinDescription(data) {
    const headers = {
      'authorization': authToken,
      'cache-control': 'no-cache',
      'content-type': 'application/json',
      'x-xos-device-id': config.deviceId,
      'x-xos-platform': 'doorlock'
    }
    logger.debug(`CODY POST cabin description ${JSON.stringify(data)}`);
    const options = {
      url: `${config.xosHost}/venues/${config.propertyCode}/doors/${config.roomId}/cabindescription`,
      method: 'PUT',
      headers: headers,
      //body: data,
      //json: true
      //body: JSON.stringify(data),
      data,
    }
    //console.log(`${config.xosHost}/venues/${config.propertyCode}/doors/${config.roomId}/cabindescription`, data);
    
    return axiosInstance.request(options).then(processAxios).then(response => {
      logger.debug(`cabindescription response url: ${options.url} payload: ${JSON.stringify(response, null, 2)}`)
      return response
    })
  }

  static serviceRoomRequest(method, date) {
    const headers = {
      'authorization': authToken,
      'cache-control': 'no-cache',
      'content-type': 'application/json',
      'x-xos-device-id': config.deviceId,
      'x-xos-platform': 'doorlock'
    }
    logger.debug(`CODY POST service request ${method}`);
    const options = {
      // date doesn't actually do anything apparently
      // kafkacat -b kafka01.xs.ocean.com:9092 -t GuestCabinRestrictions
      // todo: check to make sure that servicerequest passes shipTime to kafka event rather than GMT
      url: `${config.xosHost}/venues/${config.propertyCode}/doors/${config.roomId}/servicerequest`,//?date=${date ? encodeURIComponent(date) : this.generateDate()}`,
      method: method,
      headers: headers,
    }
    /*
    console.log("serviceRoomRequest")
    console.log(headers)
    console.log(options)
    */
    return axiosInstance.request(options).then(processAxios)
  }

  

  static getShipTime() {
    const headers = {
      'cache-control': 'no-cache',
      'content-type': 'application/json',
      'x-xos-device-id': config.deviceId,
      'x-xos-platform': 'doorlock'
    }

    const options = {
      url: `${config.xosHost}/ship/time`,
      method: 'GET',
      headers
    }

    return axiosInstance.request(options).then(processAxios)
  }

  static fetchMedallionInformation(input = {}) {
    const type = input.deviceType === MEDALLION_DEVICE ? 'medallions' : 'rfids'
    const deviceId = addHyphens(input.id)
    const major = parseInt(input.major, 16)
    const minor = parseInt(input.minor, 16)

    if (isNaN(minor) || isNaN(major)) {
      return Promise.reject('No valid device data provided to xosService->fetchMedallionInformation.')
    }

    const path = `/${type}/${deviceId}-${major}-${minor}/uiid`

    const headers = {
      'accept': '*/*',
      'authorization': authToken,
      'cache-control': 'no-cache',
      'content-type': 'application/json',
      'x-xos-device-id': config.deviceId,
      'x-xos-platform': 'doorlock'
    }

    const options = {
      url: `${config.xosHost}${path}`,
      method: 'GET',
      headers: headers
    }

    if (config.forceMockData) {
      return Promise.resolve(MockMedallionInfo);
    }
    return axiosInstance.request(options).then(processAxios).then((response) => {
      // this ought to be part of the event itself
      //clickstream.initialize({ user_id: response['user-id'] })
      return response;
    });
  }

  static fetchPersonalDetails(uuid) {
    const headers = {
      'accept': '*/*',
      'authorization': authToken,
      'cache-control': 'no-cache',
      'content-type': 'application/json',
      'x-xos-device-id': config.deviceId,
      'x-xos-platform': 'doorlock'
    }

    const options = {
      url: `${config.xosHost}/users/${uuid}/personaldetails/doorpanelbrief`,
      method: 'GET',
      headers: headers
    }

    if (config.forceMockData) {
      return Promise.resolve(MockPersonalDetails);
    }
    return axiosInstance.request(options).then(processAxios);
  }
}
