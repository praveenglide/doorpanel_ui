const axios = require('axios')
const exmConfig = require('exm-config')

const exmLogger = require('../lib/logger')
//const { createApiErrorObject } = require('../lib/clickstreamHelper')

// we can't use 'request' because it's a node library I think (require is not defined)
//const request = require('request')
// also apparently it's depreciated
module.exports.axiosInstance = axios.create();
module.exports.axiosInstance.defaults.timeout = exmConfig.requestTimeout || 30000;
module.exports.axiosInterceptorId = void 0;

module.exports.authToken = void 0;

module.exports.setupAxiosInstance = ({ config = exmConfig, logger: newLogger }) => {
  module.exports.axiosInstance.defaults.timeout = config.requestTimeout || 30000
}

module.exports.setupAxiosRequestWithRetry = ({ config = exmConfig, logger: newLogger }) => {
  const { requestTimeout, iamHost: iamHostOriginal, gxiEnv } = (config || {});
  const iamHost = iamHostOriginal || (gxiEnv ? `https://am-iam.${gxiEnv}.ocean.com` : void 0);
  const logger = newLogger || exmLogger;
  logger.debug(`setupAxiosRequestWithRetry: ${module.exports.axiosInterceptorId}`);
  module.exports.axiosInstance.defaults.timeout = requestTimeout || 30000
  // replaces httpRequestWithRetry
  module.exports.axiosInstance.interceptors.response.eject(module.exports.axiosInterceptorId)
  module.exports.axiosInterceptorId = module.exports.axiosInstance.interceptors.response.use(
    response => response, // Handle the response normally if it's successful
    error => {
      logger.info(`axios error: ${error?.config?.url} - ${error}`);
      //console.log('CODY', error)
      //console.log(error, error.stack)
      const originalRequest = error.config;
      // Check if the error is a 401 and we haven't already tried to refresh the token
      if (
        error.response?.status === 401 &&
        !originalRequest._retry &&
        !(originalRequest.url || '').includes(iamHost)
      ) {
        logger.info(`axios 401 encountered, generating auth token once`)
        originalRequest._retry = true; // Mark the request as retried
        // Call token regeneration
        return module.exports.generateAuthToken({ from401: true, config, logger }).then((data) => {
          const { token_type, access_token } = (data || {});
          logger.error(`genAuthToken2: ${JSON.stringify({ originalRequest, data })}`);
          // the capitalization matters here
          if (originalRequest.headers['authorization']) {
            originalRequest.headers['authorization'] = `${token_type} ${access_token}`;
          }
          // Retry the original request with the new token
          return module.exports.axiosInstance(originalRequest);
        }).catch((tokenError) => {
          logger.info(`axios 401 retry failed`);// ${JSON.stringify(error)}`);
          // Handle token regeneration failure
          return Promise.reject(tokenError);
        });
      }
      logger.debug(`axios error handling normally: ${error?.config?.url} (${error})`)
      // If the error is not a 401 or token regeneration failed, reject the error
      return Promise.reject(error);
    }
  );
}

module.exports.processAxios = (resp) => {
  //console.log('processAxios', resp, resp.data);
  return resp?.data;
}

/*
// disabled this for now, since we should be able to see most service failures from dynatrace
// todo: add back in? f4f4217497912b9e6d6a8a558cd76663c6973ed1
module.exports.reportError = (error) => {
  const clickstream = window.electronAPI?.clickstream;
  logger.debug(`httpRequest reportError: ${JSON.stringify(error)}`);
  const errorObj = createApiErrorObject({
    errorType: error?.statusText,
    message: error?.message,
    url: error?.request?.url,
    statusCode: error?.status,
  });
  const event = clickstream.createEvent("incident", errorObj);

  // don't send the event immediately, or otherwise the window.onerror
  // might send a metric buttload of incidents depending on if you have one
  // of those bugs that spams errors
  //event.send();
}
*/

let token = null
let tokenCapturedTime = null
const hasExpired = () => {
  if (!token) {
    return true
  }
  const now = new Date().getTime()
  return now > (tokenCapturedTime + (token.expires_in * 1000)) //expires_in (secs) needs to be converted to ms
}
module.exports.hasAuthTokenExpired = () => hasExpired();

const universalBtoa = (str) => {
  if (typeof window !== 'undefined' && typeof window.btoa === 'function') {
    return window.btoa(str); // Browser version
  } else {
    return Buffer.from(str, 'binary').toString('base64'); // Node.js version
  }
}

// todo: handle config.forceMockData in init.js config.forceMockData ? Promise.resolve(AuthMock)
module.exports.generateAuthToken = (opts) => {
  const { from401, config: newConfig, logger: newLogger } = (opts || {})
  const logger = newLogger || exmLogger
  const config = newConfig || exmConfig
  const { oauthUser, oauthPassword, accessToken, deviceId, iamHost: iamHostOriginal, gxiEnv } = (config || {});
  const iamHost = iamHostOriginal || (gxiEnv ? `https://am-iam.${gxiEnv}.ocean.com` : void 0)
  if (accessToken) {
    const data = {
      access_token: accessToken,
      token_type: 'Bearer',
      expires_in: Number.POSITIVE_INFINITY,
    };
    tokenCapturedTime = new Date().getTime();
    token = data;
    module.exports.authToken = `Bearer ${accessToken}`;
    logger.debug('generateAuthToken: using configured access token');
    return Promise.resolve(data);
  }
  //logger.debug('generateAuthToken init');
  if (!hasExpired() && !opts?.from401) {
    logger.debug(`ensureAuthToken: token cache hit`);
    return Promise.resolve(token);
  }
  logger.debug(`ensureAuthToken: token cache miss`);
  const headers = {
    // todo: there was a hardcoded token here
    'authorization': `Basic ${universalBtoa(`${oauthUser}:${oauthPassword}`)}`,
    'cache-control': 'no-cache',
    'content-type': 'application/x-www-form-urlencoded',
    'x-xos-device-id': deviceId,
    'x-xos-platform': 'doorlock'
  };
  //logger.debug(headers);
  const url = `${iamHost}/openam/oauth2/access_token?realm=%2Focean%2Fguests&grant_type=client_credentials&scope=ocean+cn+&=`;
  logger.debug(`generateAuthToken url: ${url}`);
  const options = {
    url,
    method: 'POST',
    headers: headers,
  };
  return module.exports.axiosInstance.request(options).then(module.exports.processAxios).then((data) => {
    const { token_type, access_token } = (data || {});
    const authToken = `${token_type} ${access_token}`;
    tokenCapturedTime = new Date().getTime();
    logger.debug(`generateAuthToken response ${JSON.stringify(data)} ${tokenCapturedTime}`);
    token = data;
    module.exports.authToken = authToken;
    return data;
  });
}
