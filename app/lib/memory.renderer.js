import config from 'exm-config'
import logger from './logger'

// https://seenaburns.com/debugging-electron-memory-usage/
// @ipitsyn mentioned OOM killer, lets add in some memory logging
let highestMemoryUsage = {}
let maxReached = {}

export const getMemory = () => {
  const memoryUsage = window.electronAPI.getMemoryUsage()
  const pid = window.electronAPI.getPid()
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
  window.electronAPI.writeMemoryLog({ pid, logObject })
  //logger.debug(`ipcRenderer ${JSON.stringify(window.electronAPI.getIpcInstances(), null, 2)}`)
}

export const setupMemoryLogging = () => {
  logger.debug(`showMemoryLogging ${String(!!config.showMemoryLogging)}`);
  if (config.showMemoryLogging) {
    setInterval(getMemory, 1000)
  }
}