const { ipcMain } = require('electron');
const fs = require('fs');
const RawIPC = require('node-ipc').IPC;
const constants = require('./constants.js');
const { parseStringMessage } = require('./messageHelper.js');

// # IPC init
const IPC_ID = 'door-panel-electron-app';
const IPC_LOCATION_ID = 'door-panel-medallion-location';
const IPC_RETRY_INTERVAL = 1500;
const UNIX_SOCKET_ADDR = '/tmp/mysock';
const UNIX_SOCKET_LOCATION_ADDR = '/tmp/panel-app-lok8-server-sock';

module.exports.UNIX_SOCKET_LOCATION_ADDR = UNIX_SOCKET_LOCATION_ADDR;

const ipc = new RawIPC();
const locationIpc = new RawIPC();
let isLocationSocketConnected = false;

// # IPC init
// basically I think we talk to panel-app via /tmp/mysock and it lets us know the state of the door panel

// session level clear cache
module.exports.ipcClearCache = ({ mainWindow, logger }) => {
  const session = mainWindow.webContents.session;
  session.clearStorageData(() => {
    logger.debug('Clearing storage cache.')
  });
  session.clearCache(() => {
    logger.debug('Clearing session cache.')
  });
};
module.exports.setupIPC = ({ mainWindow, logger }) => {
  ipc.config.id = IPC_ID;
  ipc.config.retry = IPC_RETRY_INTERVAL;
  // When your process dies:
	//  • FDs are auto-closed
	//  • Filesystem entry /tmp/mysock is not auto-removed
  //  → that's the “hanging inode.”
  try {
    logger.debug('setupIPC: unlinking filesystem entry');
    fs.unlinkSync(UNIX_SOCKET_ADDR);
  } catch (e) {
    logger.debug('setupIPC: unable to unlick filesystem entry, might just not exist '+e);
  }
  const sendEvent = (event) => {
    logger.debug(`setupIPC sendEvent: ${event?.type}`); //${JSON.stringify(event?.data || {})}
    mainWindow.webContents.send(constants.IPC_EVENT_NAMES, event);
    //logger.debug(`IPC_EVENT_NAMES ${JSON.stringify(event)}`);
  };
  ipc.serve(UNIX_SOCKET_ADDR, () => {
    logger.debug('setupIPC: ipc server listening on ' + UNIX_SOCKET_ADDR);
    ipc.server.on(constants.AUTH_EVENT_TYPE, (data) => sendEvent({
      type: constants.AUTH_EVENT_TYPE,
      data,
    }));
    ipc.server.on(constants.ACCESS_EVENT_TYPE, (data) => sendEvent({
      type: constants.ACCESS_EVENT_TYPE,
      data,
    }));
    ipc.server.on(constants.CREDENTIAL_ADD_EVENT, (data) => sendEvent({
      type: constants.CREDENTIAL_ADD_EVENT,
      data,
    }));
    ipc.server.on(constants.CREDENTIAL_REMOVE_EVENT, (data) => sendEvent({
      type: constants.CREDENTIAL_REMOVE_EVENT,
      data,
    }));
    ipc.server.on(constants.MEDALLION_DETECTION_CHANGED, (data) => sendEvent({
      type: constants.MEDALLION_DETECTION_CHANGED,
      data,
    }));
    ipc.server.on(constants.CREDENTIAL_REMOVE_ALL_EVENT, (data) => {
      this.ipcClearCache({ mainWindow, logger });
      sendEvent({
        type: constants.CREDENTIAL_REMOVE_ALL_EVENT,
        data,
      });
    });
    ipc.server.on(constants.MESSAGE_EVENT_TYPE, (incoming_data) => {
      const event = parseStringMessage(incoming_data);
      sendEvent(event);
    });
    ipc.server.on(constants.MEDALLION_NEAR_EVENT, (data) => sendEvent({
      type: constants.MEDALLION_NEAR_EVENT,
      data,
    }));
  });
  ipcMain.handle(constants.SESSION_STARTED, () => {
    ipc.server.start();
  });
  return () => {
    logger.debug(`setupIPC: ipc cleanup called`);
    try {
      // this seems more appropriate to get around the close FATAL
      //ipc.disconnect(UNIX_SOCKET_ADDR);
      ipc.disconnect(UNIX_SOCKET_ADDR)
      ipc.server.stop() // todo: switch back to just .stop() on 7.1.1?
    } catch (e) {
      logger.warn(`setupIPC: Unable to close the external app IPC server: ${e} ${e?.stack}`);
    }
  };
};

// # Location IPC (depreciated, I'm not sure what this does but I think it used to help with locating guests maybe?)
// undepreciated as per @sachin https://gxicloud.slack.com/archives/DHHUE4SGP/p1759762978798039
module.exports.setupLocationIpc = ({ logger, config }) => {
  if (!config.lok8ServerSocketOn) {
    logger.debug(`setupLocationIpc: skipping ${UNIX_SOCKET_LOCATION_ADDR} socket initialization`);
    return () => {};
  }
  logger.debug(`setupLocationIpc: opening ${UNIX_SOCKET_LOCATION_ADDR} socket`)
  locationIpc.config.retry = IPC_RETRY_INTERVAL;
  locationIpc.connectTo(
    IPC_LOCATION_ID,
    UNIX_SOCKET_LOCATION_ADDR,
    () => {
      locationIpc.of[IPC_LOCATION_ID].on('connect', () => {
        logger.debug(`locationIpc connected`);
        isLocationSocketConnected = true
      });
      locationIpc.of[IPC_LOCATION_ID].on('disconnect', () => {
        logger.debug(`locationIpc disconnected`);
        isLocationSocketConnected = false
      });
    }
  );
  ipcMain.handle(constants.MEDALLION_LOCATION, (event, data) => {
    if (!isLocationSocketConnected) {
      logger.warn(`loacationIpc Could not send location event to ${UNIX_SOCKET_LOCATION_ADDR} because connection is closed`);
      return;
    }
    //emiting the event to the server.
    logger.debug(`loacationIpc Sending medallion location event to ${UNIX_SOCKET_LOCATION_ADDR} sending data: ${data}`);
    locationIpc.of[IPC_LOCATION_ID].emit(
      constants.MEDALLION_LOCATION,
      data
    );
  });
  return () => {
    if (isLocationSocketConnected) {
      locationIpc.disconnect(IPC_LOCATION_ID);
    }
  };
};