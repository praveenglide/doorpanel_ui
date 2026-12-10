const { ipcMain, app } = require('electron')
const getMAC = require('getmac').default

const { getVersion } = require('./version.main.js')
const { setupAxiosInstance, setupAxiosRequestWithRetry } = require('../services/httpRequest.js')
const { fetchAndProcessManifest, fetchGxiEnv } = require('../services/xicmsService.js')

const {
  OAUTH_USER,
  OAUTH_PASSWORD,
  MQTT_USER,
  MQTT_PASSWORD,

  SESSION_TIMEOUT,
  MEDALLION_SESSION_TIMEOUT,
  MEDALLION_AUTHENTICATION_TIMEOUT,

  SHOW_GUEST_NAMES_ON_LOCK_SCREEN,

  TRANSLATIONS_FILE_PATH,
  TRANSLATIONS_LANGUAGE,

  LOG_DIR,
  LOG_FONT_SIZE,
  LOG_BUFFER_SIZE,
  DEFAULT_LOG_LEVEL,
  DEFAULT_LOG_RETENTION,

  NETWORK_ERROR_RETRY_COUNT,
  NETWORK_ERROR_RETRY_INTERVAL,

  DATA_REFRESH_INTERVAL,
  NODE_DATA_REFRESH_INTERVAL,
  REQUEST_TIMEOUT,

  SWEEPS_BANNER,
  SWEEPS_STATUS_POLL,
  OPTION_DEFINITIONS,
  ROOM_ID,
  ROOM_ID_TO_ROOM_NAME,
  COMMON_ROOM_ID_REGEX,
  SANCTUARY_CATEGORIES,
} = require('../lib/constants.js')

// # Config
module.exports.getConfig = (args) => {
  // todo: depreciated run-ui.conf
  // screen width / screen height from `uname -a` or pawan/igor script
  // 
  const gxiEnv = args.gxiEnv;
  const defaultPropertyCode = ((gxiEnv === 'xs' || gxiEnv === 'x2') ? 'PC-GP' : (gxiEnv ? `PC-${(gxiEnv || '').toUpperCase()}` : void 0))
  const propertyCode = args.propertyCode || defaultPropertyCode
  
  const config = {
    dirname: __dirname,
    version: getVersion(),
    devTools: args.devTools,
    gxiEnv,
    propertyCode,
    roomId: args.roomId || ROOM_ID,
    roomName: args.roomName,
    roomIdToRoomName: args.roomIdToRoomName || ROOM_ID_TO_ROOM_NAME,
    screenWidth: args.screenWidth, // 1024, screen.getPrimaryDisplay().workAreaSize.width
    screenHeight: args.screenHeight, // 600, screen.getPrimaryDisplay().workAreaSize.height
    windowed: args.windowed,
    showOnScreenLogging: args.showOnScreenLogging,
    logDir: args.logDir || LOG_DIR,
    consoleLogLevel: args.consoleLogLevel || DEFAULT_LOG_LEVEL, // ERROR
    fileLogLevel: args.fileLogLevel || DEFAULT_LOG_LEVEL, // ERROR
    elkLogLevel: args.elkLogLevel || DEFAULT_LOG_LEVEL, // ERROR
    logRetentionHours: args.logRetentionHours || DEFAULT_LOG_RETENTION, // default 48, max 720
    logFontSize: args.logFontSize || LOG_FONT_SIZE, // 14
    logBufferSize: args.logBufferSize || LOG_BUFFER_SIZE, // 100
    translationsFilePath: args.translationsFilePath || TRANSLATIONS_FILE_PATH,
    networkErrorRetryCount: args.networkErrorRetryCount || NETWORK_ERROR_RETRY_COUNT, // 3
    networkErrorRetryInterval: args.networkErrorRetryInterval || NETWORK_ERROR_RETRY_INTERVAL, // 15000
    sessionTimeout: args.sessionTimeout || SESSION_TIMEOUT, // 5000
    medallionSessionTimeout: args.medallionSessionTimeout || MEDALLION_SESSION_TIMEOUT, // 12000
    medallionAuthenticationTimeout: args.medallionAuthenticationTimeout || MEDALLION_AUTHENTICATION_TIMEOUT, // 20000
    requestTimeout: args.requestTimeout || REQUEST_TIMEOUT, // 30000
    showGuestNamesOnLockScreen: args.showGuestNamesOnLockScreen || SHOW_GUEST_NAMES_ON_LOCK_SCREEN,
    sweepsBanner: args.sweepsBanner || SWEEPS_BANNER,
    translationsLanguage: args.translationsLanguage || TRANSLATIONS_LANGUAGE,
    showAllUsers: args.showAllUsers,
    disableMqttCabinRestrictionStatus: args.disableMqttCabinRestrictionStatus,
    enableCabinDescriptionOnMqttEvent: args.enableCabinDescriptionOnMqttEvent,
    forceOfflineVerbiage: args.forceOfflineVerbiage,
    adaCabin: args.adaCabin,
    adaCabinButton: args.adaCabinButton,
    enableAdaCabinWheelchairAccessible: args.enableAdaCabinWheelchairAccessible,
    disableAdaCabinButtonWheelchairAccessible: args.disableAdaCabinButtonWheelchairAccessible,
    showLastName: args.showLastName,
    showSweepsMessaging: args.showSweepsMessaging,
    showMqttLogging: args.showMqttLogging,
    showMemoryLogging: args.showMemoryLogging,
    hideDndControls: args.hideDndControls,
    hideHousekeepingControls: args.hideHousekeepingControls,
    commonRoomIdRegex: args.commonRoomIdRegex || COMMON_ROOM_ID_REGEX,
    sanctuaryClassCabinIdentificationMethod: args.sanctuaryClassCabinIdentificationMethod ?? 0,
    logMouseEvents: args.logMouseEvents,
    enableAlpha: args.enableAlpha,
    audioEnabled: args.audioEnabled,
    enableRendererWatchdog: args.enableRendererWatchdog,
    showVideoFPS: args.showVideoFPS,
    enableSweeps: args.enableSweeps,
    enableSecurityPhotoDisplay: args.enableSecurityPhotoDisplay,
  }
  if (args.offlineMode) {
    return {
      ...config,
      offlineMode: true,
      forceMockData: true,
    }
  }
  // this is all network stuff, put display stuff above offlineMode above
  return {
    ...config,
    cabinVersion: args.cabinVersion, // depreciated, uses cabindescription now
    xosHost: args.xosHost || (gxiEnv ? `https://xiorchestrate-xos-svc.${gxiEnv}.ocean.com/xos` : void 0),
    xicmsHost: args.xicmsHost || (gxiEnv ? `https://xicms-exm-svc.${gxiEnv}.ocean.com:8443` : void 0),
    iamHost: args.iamHost || (gxiEnv ? `https://am-iam.${gxiEnv}.ocean.com` : void 0),
    forceMockData: args.forceMockData,
    offlineMode: false,
    deviceId: args.deviceId || (propertyCode && config.roomId ? `DoorP.${propertyCode}.${config.roomId}.${getMAC()}` : void 0),
    dataRefreshInterval: args.dataRefreshInterval || DATA_REFRESH_INTERVAL, // default 3600000 as per lib/constants.js OPTIONS_DEFINITIONS parsed by parseArguments
    nodeDataRefreshInterval: args.nodeDataRefreshInterval || NODE_DATA_REFRESH_INTERVAL, // default 3600000 as per lib/constants.js OPTIONS_DEFINITIONS parsed by parseArguments
    mqttHost: args.mqttHost || (gxiEnv ? `mqtt://inroomrmqproxy.${gxiEnv}.ocean.com` : void 0),
    mqttUser: args.mqttUser || MQTT_USER,
    mqttPassword: args.mqttPassword || MQTT_PASSWORD,
    xiApiHost: args.xiApiHost || (gxiEnv ? `https://xi-api-gateway.${gxiEnv}.ocean.com:8443` : void 0),
    sweepsHost: args.sweepsHost || (gxiEnv ? `https://xiplay-rest-api-server.${gxiEnv}.ocean.com` : void 0),
    showSweepsEnroll: args.showSweepsEnroll,
    sweepsStatusPoll: args.sweepsStatusPoll || SWEEPS_STATUS_POLL,
    // setting default user and pass since sometimes they don't update run-ui.conf on deploy.
    // todo: remove if we ever get a good grasp on deployment and can update run-ui.conf as needed
    oauthUser: args.oauthUser || OAUTH_USER,
    oauthPassword: args.oauthPassword || OAUTH_PASSWORD,
    accessToken: args.accessToken,
    lok8ServerSocketOn: args.lok8ServerSocketOn,
    disableBackgroundVideo: args.disableBackgroundVideo,
    disableLogoVideo: args.disableLogoVideo,
    enableAlpha: args.enableAlpha,
    sanctuaryCategories: args.sanctuaryCategories || SANCTUARY_CATEGORIES, // this probably should go in manifest, as with the rest of the hosts
    themeKey: args.themeKey || void 0, // I'm probably going to register the door panels as XICMS endpoints so we can change the theme that way instead, I'll depreciate and remove this once there
    lxAppsHost: args.lxAppsHost || (gxiEnv ? `https://lx${gxiEnv}apps.${gxiEnv}.cruises.princess.com` : void 0),
    disableFonts: args.disableFonts,
    // todo: merge the object a bit smarter, most of these don't have to be blocked behind offlineMode imo
    testClickstream: args.testClickstream,
    maxUserCount: args.maxUserCount,
    disableOccupancyDisplay: args.disableOccupancyDisplay,
  }
}

// # GPU Info (checking to make sure electron@13 on arm64 has GPU working - this is the same version as armv7l, so I guess both panels are running the same OS?)
// init is kind of messy, you kind of have to wait until logger is defined before you can call it. I need to clean this file up and move the definitions to the top, as well as the preload file probably,
// but this is kind of a big lift. it's not easy to tell where to chunk the items
module.exports.printGpuinfo = ({ logger }) => {
  return app.getGPUInfo('complete')
    .then((gpuInfo) => {
      logger.info(`getGPUInfo: ${JSON.stringify(gpuInfo, null, 2)}`);
      logger.info(`getGPUStatus: ${JSON.stringify(app.getGPUFeatureStatus(), null, 2)}`);
    })
    .catch((error) => {
      logger.warn(`Error fetching GPU info: ${error}`);
    });
};

module.exports.maskObj = (target = {}, source = {}) => {
  return {
    ...target, // Spread all properties from the target
    ...Object.fromEntries(
      Object.entries(source).filter(([key, value]) => value !== void 0 && key in target) // Overwrite only existing keys
    )
  };
};

module.exports.maskedPasswords = { oauthPassword: '*****', mqttPassword: '*****' };

module.exports.ensureGxiEnv = ({ currentConfig, logger }) => {
  if (currentConfig.offlineMode) {
    logger.debug(`ensureGxiEnv: offlineMode`);
    return Promise.resolve(currentConfig);
  }
  if (currentConfig.gxiEnv) {
    logger.debug(`ensureGxiEnv: using existing value ${currentConfig.gxiEnv}`);
    return Promise.resolve(currentConfig);
  }
  logger.debug(`ensureGxiEnv: fetching gxiEnv`);
  return fetchGxiEnv({ currentConfig, logger }).then((gxiEnv) => {
    logger.debug(`ensureGxiEnv: gxiEnv ${gxiEnv}`);
    // update config object
    // argsConfig stage stage 1
    const argsConfigWithGxiEnv = { ...currentConfig, gxiEnv: gxiEnv || 'xs' };
    // argsConfig stage stage 2
    const argsConfigWithGxiEnvAndHosts = module.exports.getConfig(argsConfigWithGxiEnv);
    const { __proto__, constructor, prototype, ...gxiEnvConfig } = (argsConfigWithGxiEnvAndHosts || {});
    return gxiEnvConfig;
  })
};

module.exports.setupManifest = ({ mainWindow, logger, currentConfig, resetConfig, initializeResetConfig }) => {
  // oauthUser, oauthPassword, and iamHost can't be changed via
  // manifest because this is how we fetch the auth token
  logger.debug(`setupManifest: fetching manifest for config...`);

  // initial setup?
  ipcMain.removeHandler('getConfigIPC');
  ipcMain.handle('getConfigIPC', function() {
    const maskedConfig = module.exports.maskObj(currentConfig, module.exports.maskedPasswords);
    logger.debug(`getConfigIPC original:\n ${JSON.stringify(maskedConfig, null, 2)}`);
    return Promise.resolve(currentConfig);
  });

  const fetchManifestPromise = currentConfig.offlineMode ? (
    Promise.resolve({ extendedConfig: currentConfig, resetConfig: resetConfig })
  ) : (
    module.exports.ensureGxiEnv({ currentConfig, logger }).then((gxiEnvConfig) => {
      const resolvedResetConfig = initializeResetConfig ? gxiEnvConfig : (resetConfig || gxiEnvConfig);
      return fetchAndProcessManifest({ config: gxiEnvConfig, logger }).then((manifestData) => {
        // Successfully fetched the manifest data
        logger.debug(`setupManifest: fetching manifest for config complete`);

        // Extract service endpoints and attributes from the manifest
        const { serviceEndpointsAndAttributes } = manifestData;

        // Reduce service attributes into a more usable config object
        const allowedKeys = [
          'propertyCode',
          'mqttHost',
          'mqttUser',
          'mqttPassword',
          'iamHost',
          'oauthUser',
          'oauthPassword',
          'sanctuaryCategories',
          'sanctuaryClassCabinIdentificationMethod',
          'disableMqttCabinRestrictionStatus',
          'enableCabinDescriptionOnMqttEvent',
          'showMqttLogging',
          'nodeDataRefreshInterval',
          'adaCabin',
          'adaCabinButton',
          'enableAdaCabinWheelchairAccessible',
          'disableAdaCabinButtonWheelchairAccessible',
          'translationsLanguage',
          'logMouseEvents',
          'hideHousekeepingControls',
          'hideDndControls',
          'commonRoomIdRegex',
          'dataRefreshInterval',
          'roomIdToRoomName',
          'sessionTimeout',
          'medallionSessionTimeout',
          'medallionAuthenticationTimeout',
          'requestTimeout',
          'showGuestNamesOnLockScreen',
          'forceOfflineVerbiage',
          'showLastName',
          'showAllUsers',
          'enableSweeps',
          'maxUserCount',
          'disableOccupancyDisplay',
          'enableSecurityPhotoDisplay'
        ];
        const manifestToConfig = (allowedKeys || []).reduce((collector, key) => {
          const serviceAttributeValue = ((serviceEndpointsAndAttributes || []).find(({ name }) => name === key) || {}).value;
          const serviceAttributeBoolStringValue = (serviceAttributeValue === 'true') ? true : (serviceAttributeValue === 'false') ? false : serviceAttributeValue;
          const defaultArgsValue = (OPTION_DEFINITIONS || []).find(({ name: optionName }) => optionName === key)?.defaultValue;
          const baseConfigValue = resolvedResetConfig?.[key];
          const argsValue = baseConfigValue !== void 0 ? baseConfigValue : defaultArgsValue;
          // don't use config as it might be 'dirty' from XICMS changes
          // use the argsConfig as source of 'truth' based on run-ui.conf, not whatever latest 
          // cached 'config' is, which is mutated
          //const configValue = config[key] !== void 0 ? config[key] : argsValue;
          const mergedConfigValue = serviceAttributeBoolStringValue !== void 0 ? serviceAttributeBoolStringValue : argsValue;
          return {
            ...collector,
            [key]: mergedConfigValue,
          }
        }, {});
        const extendedConfig = Object.assign({}, gxiEnvConfig, manifestToConfig);
        logger.debug(`setupManifest serviceEndpointsAndAttributes: ${JSON.stringify(serviceEndpointsAndAttributes, null, 2)}`)
        logger.debug(`setupManifest manifestToConfig: ${JSON.stringify(manifestToConfig, null, 2)}`);
        logger.debug(`setupManifest gxiEnvConfig: ${JSON.stringify(gxiEnvConfig, null, 2)}`);
        logger.debug(`setupManifest extendedConfig: ${JSON.stringify(extendedConfig, null, 2)}`);
        return { extendedConfig, resetConfig: resolvedResetConfig };
      }).catch((error) => {
        logger.debug(`setupManifest: unable to fetch manifest ${error}`)
        return { extendedConfig: gxiEnvConfig, resetConfig: resolvedResetConfig };
      });
    })
  );
  
  return fetchManifestPromise.then(({ extendedConfig, resetConfig }) => {
    //logger.debug(`extendedConfig:\n ${JSON.stringify(extendedConfig, null, 2)}`);
    // Mask sensitive parts of the extended configuration
    const maskedExtendedConfig = module.exports.maskObj(extendedConfig, module.exports.maskedPasswords);
    // regenerate the config urls with gxiEnv
    const updatedConfig = module.exports.getConfig(extendedConfig);

    // Setup an IPC handler to return the configuration when requested
    ipcMain.removeHandler('getConfigIPC');
    ipcMain.handle('getConfigIPC', () => {
      logger.debug(`getConfigIPC extended:\n ${JSON.stringify(maskedExtendedConfig, null, 2)}`);
      return Promise.resolve(updatedConfig);
    });
    // mainWindow only gets passed via setupConfigInterval
    // and not setupConfig as mainWindow isn't created yet
    // this basically just ensures that the config updates are
    // ingested by the renderer process
    if (mainWindow) {
      mainWindow.webContents.send('configFetch', updatedConfig);
    }

    setupAxiosRequestWithRetry({ config: updatedConfig, logger });
    // Assign the extended configuration to the original config object
    //Object.assign(gxiEnvConfig, regeneratedConfig);

    // argsConfig stage 4 (run-ui.conf+defaults+gxiEnv+generated defaults+xicms manfiest: manifest fetched via gxiEnv host, now hosts get updated based on XICMS manifest)
    return { updatedConfig, resetConfig };
  });
};

module.exports.setupConfig = ({ argsConfig, logger }) => {
  logger.debug(`setupConfig: setting up axios...`)
  return Promise.resolve()
    .then(() => {
      // Setup Axios instance with the current configuration and logger
      setupAxiosInstance({
        // argsConfig stage 1 (run-ui.conf+defaults: post first getConfig, hosts filled out if possible, but likely no gxiEnv) ->
        config: argsConfig,
        logger
      });
    })
    .then(() => {
      return new Promise((resolve) => {
        const maxDelay = (argsConfig.devTools || argsConfig.windowed) ? 1000 : 15 * 1000;
        const randomDelay = Math.random() * maxDelay;
        logger.debug(`setupConfig: delaying initial fetch ${randomDelay}ms...`);
        setTimeout(resolve, randomDelay);
      });
    })
    .then(() => {
      logger.debug(`setupConfig: fetching manifest...`)
      return module.exports.setupManifest({
        logger,
        // argsConfig stage 3 (run-ui.conf+defaults+gxiEnv+generated defaults: fills out hosts via getConfig/gxiEnv) ->
        currentConfig: argsConfig,
        resetConfig: argsConfig,
        initializeResetConfig: true,
      });
    })
    .then(({ updatedConfig, resetConfig }) => {
      // Print GPU information
      module.exports.printGpuinfo({ logger });

      setupAxiosRequestWithRetry({ config: updatedConfig, logger });

      // Return the final extended configuration
      // argsConfig stage 1 (run-ui.conf+defaults: post first getConfig, hosts filled out if possible, but likely no gxiEnv) ->
      return { updatedConfig, resetConfig };
    });
};
