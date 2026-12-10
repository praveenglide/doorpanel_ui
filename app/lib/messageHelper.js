const constants = require('./constants')

module.exports.parseStringMessage = function (message) {
  const split = message.split('-')

  return {
    type: constants.ACCESS_EVENT_TYPE,
    data: {
      deviceType: split[0],
      id: split[1],
      major: split[2],
      minor: split[3],
      access: split[4],
    },
  }
}

module.exports.getDeviceId = (incomingData = {}) => {
  const { id, major, minor, deviceType } = incomingData

  return `${ id || constants.UNKNOWN_DEVICE_ID }-${ major }-${ minor }-${ deviceType }`
}
