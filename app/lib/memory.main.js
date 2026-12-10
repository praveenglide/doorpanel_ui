const process = require('process');
const path = require('path');
const fs = require('fs');
const { ipcMain } = require('electron')
const { LOG_DIR } = require('./constants.js');

let highestMemoryUsage = {}
let maxReached = {}
module.exports.setupMemoryLogging = ({ args, logger }) => {
  const logDir = args.logDir || LOG_DIR;
  const getMemory = () => {
    const memoryUsage = process.memoryUsage()
    const newHighestMemoryUsage = Object.entries(memoryUsage).reduce((collector, [key, value]) => {
      const previousHighestValue = highestMemoryUsage[key] || 0
      const isValueHigher = value > previousHighestValue;
      if (isValueHigher) {
        maxReached[key] = [...(maxReached[key] || []), `${new Date().toLocaleString()}: ${value/(1000.0*1000)}`]
      }
      return {
        ...collector,
        [key]: isValueHigher ? value : highestMemoryUsage[key],
      }
    }, {});
    highestMemoryUsage = newHighestMemoryUsage;
    const logObject = JSON.stringify(Object.entries(memoryUsage).reduce((collector, [key, value]) => {
      return {
        ...collector,
        [key]: {
          now: value/(1000.0*1000),
          max: highestMemoryUsage[key]/(1000.0*1000),
          maxReached: maxReached[key],
        }
      }
    }, {}), null, 2);
    //console.log(logObject)
    // handle main memory logging
    fs.writeFileSync(`${logDir}/log-node.json`, `{"node:${process.pid}": ${logObject}}`)
    //console.log('ipcMain', ipcMain.eventNames().map(name => ({listeners: ipcMain.rawListeners(name), channel: name})))
  }
  if (args.showMemoryLogging) {
    logger.debug('enabling memory logging');
    setInterval(getMemory, 1000)
  }
  // handle renderer memory logging
  ipcMain.handle('writeMemoryLog', (event, { pid, logObject }) => {
    fs.writeFileSync(`${logDir}/log-ui.json`, `{"ui:${pid}": ${logObject}}`)
  });
}

module.exports.setupDevTools = () => {
  // <devTools>
  const { default: installExtension, REACT_DEVELOPER_TOOLS, REDUX_DEVTOOLS } = require('electron-devtools-installer');
  const env = process.env.NODE_ENV || 'production';
  if (env === 'development') {
    require('electron-reload')(__dirname, {
      electron: path.join(__dirname, '..', 'node_modules', '.bin', 'electron'),
      //hardResetMethod: 'exit'
    });
  }
  // </devTools>
}