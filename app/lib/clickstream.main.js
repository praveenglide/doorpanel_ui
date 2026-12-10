const { ipcMain } = require('electron')
const clickstream = require("exm-clickstream")
const { setLoggerClickstream } = require('./logger.main.js')
const { createUncaughtExceptionObject, createApiErrorObject } = require('./clickstreamHelper.js')

// const clickstream = remote.getGlobal('clickstream'), we don't do this anymore since accessing the getGlobal proxy slows down the app
// instead, we initiate an instance of exm-clickstream in the main process (init.js) using config from args

let cl = void 0

module.exports.clickstream = clickstream
module.exports.createUncaughtExceptionObject = createUncaughtExceptionObject
module.exports.createApiErrorObject = createApiErrorObject

module.exports.initializeClickstream = (config) => {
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

module.exports.setupClickstream = ({ config, logger }) => {
  if (!config.offlineMode) {
    logger.debug('Initializing clickstream')
    const clickstreamConfig = Object.assign({}, config, { logger })
    cl = this.initializeClickstream(clickstreamConfig)
    setLoggerClickstream(cl)
    ipcMain.handle('sendClickstream', (e, { action, type, opts }) => {
      logger.debug(`sendClickstream ${action} ${type} ${JSON.stringify(opts)}`);
      if (!['initialize', 'createEvent', 'reportEvents'].includes(action)) return;
      const event = cl[action](type, opts);
      if (action==='createEvent') event.send();
    });
    //global.clickstream = clickstream
    return cl;
  }
}