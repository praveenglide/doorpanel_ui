const { contextBridge, ipcRenderer, webFrame } = require('electron');

// sandboxing means require is limited https://stackoverflow.com/a/73587628/2077884
//const { IPC_EVENT_NAMES, MEDALLION_LOCATION, SESSION_STARTED } = require('./lib/constants');

/*
// for contextIsolation: true
const contextBridge = {
  exposeInMainWorld: (windowKey, obj) => {
    window[windowKey] = obj
  }
}
*/

contextBridge.exposeInMainWorld("electronAPI", {
  // don't just pass the callback to ipcRenderer.on, otherwise you'll leak _event
  // I think this causes a memory leak in RSS https://www.electronjs.org/docs/latest/tutorial/ipc#2-expose-ipcrendereron-via-preload
  clearCache: () => webFrame.clearCache(),
  onEvent: (callback) =>
    //ipcRenderer.on(IPC_EVENT_NAMES, (_event, data) => callback(data),
    ipcRenderer.on('event', (_event, data) => {
      if (!data) return;
      callback(data)
    }),
  onLogBatch: (callback) => ipcRenderer.on('IPC_LOG_BATCH', (_event, data) => {
      if (!data) return;
      callback(data)
    }),
  onMqttInRoom: (callback) => ipcRenderer.on('MQTT_IN_ROOM_EVENT', (_event, data) => {
      if (!data) return;
      callback(data)
    }),
  onMqttCabinRestriction: (callback) =>
    ipcRenderer.on('MQTT_CABIN_RESTRICTION_EVENT', (_event, data) => {
      if (!data) return;
      callback(data)
    }),
  /*
  onMqttDoorEvent: (callback) =>
    ipcRenderer.on('MQTT_DOOR_EVENT', (_event, data) => callback(data)),
  */
  sendMedallionLocation: (payload) =>
    //ipcRenderer.invoke(MEDALLION_LOCATION, payload),
    ipcRenderer.invoke('medallion_location', payload),
  sendSessionStarted: (payload) => 
    //ipcRenderer.invoke(SESSION_STARTED, payload),
    ipcRenderer.invoke('session_started', payload),
  sendLog: (level, message) =>
    ipcRenderer.invoke("sendLog", { level, message }),
  getConfigIPC: () => ipcRenderer.invoke("getConfigIPC"),
  onConfigFetch: (callback) => ipcRenderer.on("configFetch", (_event, data) => {
      if (!data) return;
      callback(data)
    }),
  getTranslationsFromFile: () => ipcRenderer.invoke("getTranslationsFromFile"),
  clickstream: {
    createEvent: (type, opts) =>
      ipcRenderer.invoke("sendClickstream", {
        action: "createEvent",
        type,
        opts,
      }),
  },
  logger: {
    debug: (message) =>
      ipcRenderer.invoke("sendLog", { level: "debug", message }),
    info: (message) =>
      ipcRenderer.invoke("sendLog", { level: "info", message }),
    warn: (message) =>
      ipcRenderer.invoke("sendLog", { level: "warn", message }),
    error: (message) =>
      ipcRenderer.invoke("sendLog", { level: "error", message }),
    fatal: (message) =>
      ipcRenderer.invoke("sendLog", { level: "fatal", message }),
  },
  storeXOSSessionCookie: (token) => ipcRenderer.invoke('storeXOSSessionCookie', token),
  getAppIsPackaged: () => ipcRenderer.invoke('getAppIsPackaged'),
  getMemoryUsage: () => process.memoryUsage(),
  getPid: () => process.pid,
  writeMemoryLog: (payload) => ipcRenderer.invoke('writeMemoryLog', payload),
  getIpcInstances: () => ipcRenderer.eventNames()
    .map(name => ({listeners: ipcRenderer.rawListeners(name).length, channel: name})),
  sendRendererWatchdogPing: () => ipcRenderer.invoke('rendererWatchdogPing'),
});

if (true) {
  // pinch to zoom disabled by default for now
  webFrame.setVisualZoomLevelLimits(1, 1);
} else {
  // pinch to zoom
  webFrame.setVisualZoomLevelLimits(1, 3);
  let resetZoomTimeout = null;
  window.visualViewport.addEventListener("resize", () => {
    if (window.visualViewport.scale > 1) {
      console.log(`pinch to zoom ${window.visualViewport.scale}`);
      clearTimeout(resetZoomTimeout);
      resetZoomTimeout = setTimeout(() => {
        console.log(`pinch to zoom reset`);
        webFrame.setVisualZoomLevelLimits(1, 1);
        webFrame.setVisualZoomLevelLimits(1, 3);
      }, 30 * 1000);
    }
  });
}

/*
contextBridge.exposeInMainWorld('hello', {
  world: true,
})
*/