const path = require('path')
const url = require('url')
const { ipcMain, app, BrowserWindow, screen } = require('electron')
const process = require('process')
const os = require('os')
//const crypto = require('crypto')

const { parseArguments } = require('./lib/commandLineHelper.main.js')
const { setupMemoryLogging } = require('./lib/memory.main.js')
const { shouldPrintVersion } = require('./lib/version.main.js')
const { setupIPC, ipcClearCache, setupLocationIpc } = require('./lib/ipc.main.js')
const { setupMQTT, setupConfigInterval, getMqttClose } = require('./lib/mqtt.main.js')
const { setupLogger } = require('./lib/logger.main.js')
const { attachFileLogger, attachElkLogger, attachConsoleLogger } = require('./lib/loggerHelper.js');
const { setupTranslations } = require('./lib/translations.main.js')
const { setupConfig, getConfig, maskObj, maskedPasswords } = require('./lib/config.main.js')
const { setupClickstream } = require('./lib/clickstream.main.js')

let logger;

// # args init
const main = function () {
  // # Config
  // argsConfig stage 0 (raw run-ui.conf: args, raw run-ui.sh passed values, no defaults ie logDir) ->
  // argsConfig stage 1 (run-ui.conf+defaults: post first getConfig, hosts filled out if possible, but likely no gxiEnv) ->
  // argsConfig stage 2 (run-ui.conf+defaults+gxiEnv: gxiEnv from service obtained) ->
  // argsConfig stage 3 (run-ui.conf+defaults+gxiEnv+generated defaults: fills out hosts via getConfig/gxiEnv) ->
  // argsConfig stage 4 (run-ui.conf+defaults+gxiEnv+generated defaults+xicms manfiest: manifest fetched via gxiEnv host, now hosts get updated based on XICMS manifest)
  // here args is argsConfig stage 0
  //let config = {};
  // argsConfig stage 0: raw arguments / run-ui.conf settings, no generated gxiEnv hosts (args)
  // this should basically never be used on it's own
  const args = parseArguments();

  // localFlag: below flags cannot be set via XICMS, and are only set on launch
  // # Print Version
  // localFlag:   --version
  shouldPrintVersion(args);

  // argsConfig stage 1 (run-ui.conf+defaults: post first getConfig, hosts filled out if possible, but likely no gxiEnv) ->
  const argsConfig = getConfig(args);
  // # Logger setup
  // localFlag:   --consoleLogLevel
  // localFlag:   --logBufferSize
  // localFlag:   --logDir
  logger = setupLogger({ args: argsConfig });
  logger.info(`panel-ui init.js, starting...`);

  // localFlag:   --fileLogLevel
  // localFlag:   --logRetentionHours
  logger.debug(`main: attaching file logger...`);
  attachFileLogger({ config: argsConfig, logger });
  logger.debug(`DEBUG accessToken from run-ui.conf: ${args.accessToken || '<missing>'}`);

  const maskedArgs = maskObj(args, maskedPasswords);
  const maskedConfig = maskObj(argsConfig, maskedPasswords);
  logger.debug(`main: Arguments:\n ${JSON.stringify(maskedArgs, null, 2)}`);
  logger.debug(`main: Config:\n ${JSON.stringify(maskedConfig, null, 2)}`);

  // # Memory Debugger
  // https://seenaburns.com/debugging-electron-memory-usage/
  // @ipitsyn mentioned OOM killer, lets add in some memory logging
  // localFlag   --showMemoryLogging
  setupMemoryLogging({ args: argsConfig, logger });

  // # Proxy Debug  
  //app.commandLine.appendSwitch('proxy-server', 'socks5://localhost:1080');
  // I just wanted to add more information about this since I think maybe this has to do
  // with why certain ships were appearing with tons of new panel-ui queues in MQTT
  // RabbitMQ, they mentioned that the hardware kept restarting because the panel-ui
  // was trying continuously to write to this directory but since it was read-only,
  // it couldn't write and that was causing the whole panel-ui to restart continously
  // https://gxicloud.slack.com/archives/C02SF712PA5/p1726250705749599
  // if this was the case though, I don't remember seeing anything in the dmesg or
  // journalctl indicating these panels indicating that it was getting killed
  // due to EACCES / EIO / ENOSPC or anything like that when I was investigating
  // the large amount of 0 consumer auto-delete queues (which seem to maybe be just
  // an artifact of hard kill on old RMQ nodes which then lose the automatic keepalive handler
  // so the queues just stay open forever when the nodes come back online if 
  // the clientId has changed, ie. if the panel-ui process has been killed due to 
  // this EACCES error)
  // ie. Failed to write to userData directory: Error: EACCES: permission denied, open '/path/to/userData/some-file.txt'
  /*
  Hitixa Patel
  @ipitsyn
  @cody
  Recently, we were working on xap4.0 OS having panel-ui v7.0.0 integrated. During testing we have observed some different scenarios listed below compared to UI v2.7.0.
  1) panel-ui service getting killed with read-only rootfs.
  2) With read-write mode of rootfs, the service started working with a blank white screen only when the ethernet link is down.
  3) With read-write mode of rootfs and ethernet link up, UI started working as expected.
  Above 3 test conditions have been observed with OS first boot up.
  Throughout this testing, we figured out that UI is trying to create ocean dir at /root/. config/ location on very first boot up or expecting ocean at desire location. However, OS has root partition read only, it is not able to create it and consistently getting killed. Once /rootfs mode set to rw mode, it creates an ocean dir and started working without fail.
  So as a quick workaround, we managed it by setting rootfs in read-write mode for the first boot up. Let me know, if there is any other way to handle it.
  Apart from this ocean dir, why panel-UI v7.0.0 needs ethernet link up on first boot up?
  */

  // # More app stuff
  // Scale factor on the panel display is messed up.
  // According to Nytec, this will not change.
  // todo: see if we can comment these out on sun
  // todo: try getting some of the images as svg so we can zoom to 3x better
  app.commandLine.appendSwitch('high-dpi-support', 1)
  //app.commandLine.appendSwitch('autoplay-policy', 'no-user-gesture-required');
  //app.commandLine.appendSwitch('no-user-gesture-required', 1)
  app.commandLine.appendSwitch('force-device-scale-factor', 1)
  app.on('accessibility-support-changed', (accessibilitySupportEnabled) => {
    console.log('accessibilitySupportEnabled', accessibilitySupportEnabled);
    //app.setAccessibilitySupportEnabled(accessibilitySupportEnabled);
  });

  // # Set userData to /tmp (on arm64 devices they don't have writable /root)
  app.setPath('userData', path.join(os.tmpdir(), 'panel-ui'));
  ipcMain.handle('getAppIsPackaged', () => app.isPackaged);
  
  // localFlag:   --offlineMode, --nodeDataRefreshInterval
  return setupConfig({
    // argsConfig stage 1 (run-ui.conf+defaults: post first getConfig, hosts filled out if possible, but likely no gxiEnv) ->
    argsConfig,
    logger
  })
    .then(({ updatedConfig, resetConfig }) => {
      //const { __proto__, constructor, prototype, ...safeRegeneratedConfig } = (regeneratedConfig || {});
      //Object.assign(config, safeRegeneratedConfig);

      // # Logger
      // launchFlag: below flags can have settings in XICMS, but are only set on launch
      // launchFlag:   --gxiEnv / --xiApiHost / --elkLogLevel
      attachElkLogger({ config: updatedConfig, logger });

      // # Translations
      // launchFlag:   --translationsFilePath
      setupTranslations({ config: updatedConfig, logger });

      // # Clickstream, todo: depreciate and send inside renderer
      // launchFlag:   --xosHost, --deviceId
      setupClickstream({ config: updatedConfig, logger });

      // # App Start
      return app.whenReady().then(() => ({ updatedConfig, resetConfig }));
    })
    .then(({ updatedConfig, resetConfig }) => {
      const primaryDisplay = screen.getPrimaryDisplay()
      const { width, height } = primaryDisplay.workAreaSize
      //if (env === 'development') {
      //  installExtension([REACT_DEVELOPER_TOOLS, REDUX_DEVTOOLS])
      //    .then((name) => console.log(`Added Extension:  ${name}`))
      //    .catch((err) => console.log('An error occurred: ', err));
      //}
      // launchFlag:   --windowed, --screenWidth, --screenHeight, --xosHost
      const mainWindow = new BrowserWindow({
        frame: false,
        fullscreen: !updatedConfig.windowed,
        width: updatedConfig.screenWidth || width,
        height: updatedConfig.screenHeight || height,
        transparent: false,
        webPreferences: {
          preload: path.join(app.getAppPath(), 'app/preload.js'),
          // process.memoryUsage() requires sandbox:false, which we might need to diagnose memory leaks
          // but otherwise we shoudn't need to unsandbox
          nodeIntegration: updatedConfig.showMemoryLogging ? true : false,
          //contextIsolation: false,
          contextIsolation: true,
          //sandbox: false,
        },
      });

      if (updatedConfig.windowed) mainWindow.maximize();

      // setup XOS session cookie for fetching profile pic
      ipcMain.handle('storeXOSSessionCookie', (_event, access_token) => {
        const defaultSession = mainWindow.webContents.session;
        //const defaultSession = electronSession.defaultSession;
        //const url = `${new URL(updatedConfig.xosHost).protocol}//${new URL(updatedConfig.xosHost).host}`;
        logger.debug(`storeXOSSessionCookie ${JSON.stringify({
          url: updatedConfig.xosHost,
          name: 'ocean_auth_token',
          //value: token.access_token,
          secure: true,
          sameSite: 'no_restriction'
        })}`);
        return defaultSession.cookies.set({
          url: updatedConfig.xosHost,
          name: 'ocean_auth_token',
          value: access_token,
          secure: true,
          sameSite: 'no_restriction'
        }, (error) => {
          if ( !error ) {
            return
          }
          logger.error('Unable to set authorization cookie', error)
        })
      });

      // add logger that sends logs from node to renderer
      // (not sure why we need this other than for debug)
      attachConsoleLogger({ config: updatedConfig, logger, mainWindow });

      // Setup IPC
      const closeIpc = setupIPC({ mainWindow, logger });

      // Setup Location IPC
      const closeLocationIpc = setupLocationIpc({ config: updatedConfig, logger });

      // Setup MQTT
      // basically closeMQTT might change 
      setupMQTT({ mainWindow, updatedConfig, logger }); // sets module.exports.closeMqtt which is used below in getMqttClose
      const closeConfigInterval = setupConfigInterval({
        mainWindow,
        logger,
        // argsConfig stage 4 (run-ui.conf+defaults+gxiEnv+generated defaults+xicms manfiest: manifest fetched via gxiEnv host, now hosts get updated based on XICMS manifest)
        initialXicmsManifestConfig: updatedConfig,
        // argsConfig stage 3 (run-ui.conf+defaults+gxiEnv+generated defaults: fills out hosts via getConfig/gxiEnv) ->
        resetConfig,
      });

      // Cleanup function
      const cleanup = (callback) => {
        logger.debug('cleaning up.....');
        const mqttClose = getMqttClose(); // gets the latest module.exports.closeMqtt from mqtt.main.js without having to worry about when the import cache occurs
        closeIpc();
        closeLocationIpc();
        closeConfigInterval();
        mqttClose(() => {
          // make sure the browser window really goes away, which also closes its X‑socket
          if (mainWindow && !mainWindow.isDestroyed()) {
            logger.debug('destroying mainWindow...');
            mainWindow.destroy();
          }
          logger.flushLogs(); // make sure everything hits disk/stdout before Node exits
          callback();
        });
      };

      // Setup SIGINT/SIGTERM/on quit
      process.on('SIGINT', () => {
        logger.warn('SIGINT...');
        app.quit();
      });
      process.on('SIGTERM', () => {
        logger.warn('SIGTERM...');
        app.quit();
      });
      mainWindow.on('close', () => logger.debug('Main window closing...'));
      // app.quit emits...
      // before-quit – ensure final log flush
      app.on('window-all-closed', () => {
        logger.debug('window-all-closed cleanup complete, app.quit()')
        app.quit()
      });
      app.on('will-quit', (event) => {
        event.preventDefault();
        logger.info('will-quit – about to exit');
        cleanup(() => {
          logger.info('will-quit cleanup complete');
          app.exit(0);
        })
      });
      process.on('exit', (code) => console.log(`Process exiting with code: ${code}`));
      app.on('quit', () => console.log('app.quit'));
      
      mainWindow.webContents.on('render-process-gone', (event, details) => {
        console.log('ERROR: render-process-gone...');
        const { reason, exitCode } = (details || {});
        logger.error(`ERROR: render-process-gone ${reason} ${exitCode}`);
        logger.error('Renderer process gone – initiating graceful shutdown');
        app.quit();
      });
      mainWindow.webContents.on('did-fail-load', (event, errorCode, errorDescription, validatedURL) => {
        console.log('ERROR: did-fail-load...');
        logger.error(`ERROR: did-fail-load (${errorCode}): ${errorDescription} @ ${validatedURL}`);
      });
      mainWindow.webContents.on('crashed', () => {
        console.log('ERROR: WebContents crashed!');
        logger.error('WebContents crashed – initiating graceful shutdown');
        app.quit();
      });
      mainWindow.webContents.session.webRequest.onErrorOccurred((details) => {
        logger.error(`WEBREQUEST ERROR: ${details.error} url=${details.url} method=${details.method} resourceType=${details.resourceType}`);
      });

      // Clear browser session on launch
      ipcClearCache({ mainWindow, logger });

      // Launch start page, todo: fix __diname
      /*
      mainWindow.loadURL('chrome://gpu');
      setTimeout(() => {
        mainWindow.webContents.executeJavaScript(`
          window.scrollTo(0, document.body.scrollHeight);
        `);
      }, 2000);
      */
      ///*
      mainWindow.loadURL(url.format({
        pathname: path.join(__dirname, 'dist/index.html'),
        protocol: 'file:',
        slashes: true,
      }));
      //*/
      // launchFlag:   --enableRendererWatchdog
      if (updatedConfig.enableRendererWatchdog) {
        let lastPing = Date.now();
        ipcMain.handle('rendererWatchdogPing', () => {
          lastPing = Date.now();
        });
        setInterval(() => {
          logger.debug(`checking rendererWatchdogPing... ${Date.now() - lastPing}`);
          // if the renderer hasn't pinged in 30 seconds, force a restart
          // this is a bit aggressive, but it should be safe
          // and it will help us catch any unresponsive renderers
          if (Date.now() - lastPing > 30000) {
            logger.error('ERROR: Renderer unresponsive — forcing restart');
            logger.error('ERROR: MainWindow crashed:', mainWindow.webContents.isCrashed && mainWindow.webContents.isCrashed());
            logger.error('ERROR: MainWindow destroyed:', mainWindow.webContents.isDestroyed());
            app.quit();
          }
        }, 5000);
      }

      // Debug, open dev tools
      // launchFlag:   --devTools
      if (updatedConfig.devTools) {
        mainWindow.webContents.openDevTools();
      }
    })
    .catch((e) => {
      try {
        logger.error(`ERROR: launching main: ${e}`);
        logger.error(e.stack);
      } catch (e2) {
        console.log(`ERROR: launching main: ${e} ${e2}`);
        console.log(e.stack);
      }
    });
};

// Execute main
try {
  console.log('panel-ui init.js main()');
  main();
} catch (e) {
  console.log(`ERROR: in main function: ${e}`);
}