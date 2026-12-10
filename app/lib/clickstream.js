// const clickstream = remote.getGlobal('clickstream'), we don't do this anymore since accessing the getGlobal proxy slows down the app
// instead, we initiate an instance of exm-clickstream in the main process (init.js) using config from args

const clickstream = require("exm-clickstream");
const { createUncaughtExceptionObject, createApiErrorObject } = require('./clickstreamHelper')

const initializeClickstream = (config) => {
  // polyfill fetch()
  require("isomorphic-fetch");

  clickstream.initialize({
    xos_url: config.xosHost,
    application_id: "DoorPanelClient-1",
    session_id: "",
    platform: "DOORLOCK",
    device_id: config.deviceId,
    retry_strategy: "simple",
    user_id: "",
    logger: config.logger,
  });
  clickstream.reportEvents();

  return clickstream;
};

module.exports = {
  clickstream,
  initializeClickstream,
  createUncaughtExceptionObject,
  createApiErrorObject,
}