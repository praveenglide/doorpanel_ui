import config from 'exm-config'

import { axiosInstance, processAxios, authToken } from './httpRequest'
import LocationMock from './mocks/location.json'

export default class locationService {
  static getUsersLocation(body = []) {
    if (!body.length || !config.xiApiHost) {
      return Promise.reject(new Error('User Ids not provided or no xiApiHost config option.'))
    }
    
    const headers = {
      'cache-control': 'no-cache',
      'content-type': 'application/json',
      'authorization': authToken,
      'venueId': config.propertyCode,
      'roomId': config.roomId,
      'x-xos-device-id': config.deviceId,
      'x-xos-platform': 'doorlock'
    }
    const options = {
      url: `${ config.xiApiHost }/v1/users/location/${ body.join() }`,
      method: 'GET',
      headers,
    }
    

    if (config.forceMockData) {
      return Promise.resolve(LocationMock);
    }
    return axiosInstance.request(options).then(processAxios);
  }
  static getUsersLocation2(body = []) {
    if (!body.length || !config.xosHost) {
      return Promise.reject(new Error('User Ids not provided or no xosHost config option.'))
    }
    
    const headers = {
      'cache-control': 'no-cache',
      'content-type': 'application/json',
      'authorization': authToken,
    }
    const options = {
      url: `${ config.xosHost }/venues/${config.propertyCode}/doors/${config.roomId}/guest/locations`,
      method: 'POST',
      headers,
      data: JSON.stringify({ guests: body }),
    }

    if (config.forceMockData) {
      return Promise.resolve(LocationMock);
    }
    return axiosInstance.request(options).then(processAxios);
  }
}
