const config = require('exm-config')

const { axiosInstance, processAxios, authToken } = require('./httpRequest')

module.exports.fetchGuestEntitlements = (uiid) => {
  const headers = {
    'authorization': authToken,
    'x-xos-device-id': config.deviceId,
    'x-xos-platform': 'doorlock',
  }
  // https://lxxsapps.xs.cruises.princess.com/api/guest-folio/portfolio/entitlements?uiid=ocean-a5d8de18-c788-445f-b9bd-56e6f120d4ae
  // https://gxicloud.slack.com/archives/D050JS9RSCQ/p1729548813670689
  const options = {
    url: `${config.lxAppsHost}/api/guest-folio/portfolio/entitlements?uiid=${uiid}`,
    method: 'GET',
    headers: headers
  }
  //console.log('CODY fetchGuestEntitlements', options)
  return axiosInstance.request(options).then(processAxios);
}
