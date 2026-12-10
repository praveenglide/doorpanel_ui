const { ipcMain } = require('electron')
const { createEXMLogger, startLogFileRetention } = require('./loggerHelper.js')
const { createUncaughtExceptionObject } = require('./clickstreamHelper.js')

let clickstream = void 0
let logger = void 0

//  attempts to send a clickstream incident on error
//  the old version of this would send a POST request every error, which
//  was bad if you had a situation like MQTT access was down, which
//  would throw an incident/PUT per second 
const uncaughtExceptionHandler = (error) => {
  try {
    //debugger;
    logger.fatal(`ERROR: main JS Uncaught Exception ${String(error)}`);
    //logger.flushLogs();
    // I think clickstream will likely alawys be null here
    if (!clickstream) {
      return
    }
    console.log('bypassed clickstream');
    const errorObj = createUncaughtExceptionObject(error)
    const event = clickstream.createEvent("incident", errorObj);
    //event.send();
  } catch (e) { console.log('ERROR: uncaughtExceptionHandler node ', e); }
}

module.exports.setLoggerClickstream = (cl) => {
  clickstream = cl
}

module.exports.setupLogger = ({ args }) => {
  logger = createEXMLogger({ args, uncaughtExceptionHandler })
  
  ipcMain.handle('sendLog', (e, payload) => {
    const { level, message } = payload;
    if (!['debug', 'info', 'warn', 'error', 'fatal'].includes(level)) return;
    return logger[level](message);
  });

  return logger
}

