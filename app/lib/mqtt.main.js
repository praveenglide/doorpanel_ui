const mqtt = require('mqtt')
const logger = require('exm-logger')
const getMAC = require('getmac').default
const { setupManifest } = require('../lib/config.main.js')
const { NEXT_POLLING_MIN_INTERVAL, NEXT_POLLING_VARIATION } = require('../lib/constants.js')

const noOpCloseMqtt = (callback = () => {}) => {
  logger.debug('noOp mqtt cleanup called');
  callback();
};

let client = null;
module.exports.closeMqtt = noOpCloseMqtt;
module.exports.getMqttClose = () => {
  return module.exports.closeMqtt || noOpCloseMqtt;
}

// MQTT manifest refresh interval randomizer from index
module.exports.randomize = (seed, minSeed, variation) => {
  const min = Math.max(seed, minSeed) * (1 - variation);
  const max = Math.max(seed, minSeed) * (1 + variation);
  const random = Math.floor(Math.random() * (max - min)) + min;
  return random;
}

module.exports.setupConfigInterval = ({
  mainWindow,
  logger: passedLogger,
  // argsConfig stage 4 (run-ui.conf+defaults+gxiEnv+generated defaults+xicms manfiest: manifest fetched via gxiEnv host, now hosts get updated based on XICMS manifest)
  // used to pull current config
  initialXicmsManifestConfig,
  // used to reset to default when manifest key disappears
  // you must monitor changes to whatever the last fetched manifest is,
  // but reset to gxiEnvConfig
  resetConfig,
}) => {
  const configIntervalLogger = passedLogger || logger;
  // basically when we first start we want to capture the original run-ui.conf
  // settings since manifest will either A) define mqttHost (use that)
  // or B) not define mqttHost and then we need to fall back on the run-ui.conf
  // values
  // it's a bit complex here as we also have to store a version of the 
  // manifest to compare against to tell if we have any changes
  // basically we compare run-ui + old manifest to run-ui + new manifest
  // argsConfig stage 4 cache (run-ui.conf+defaults+gxiEnv+generated defaults+xicms manfiest: manifest fetched via gxiEnv host, now hosts get updated based on XICMS manifest)
  let cachedXicmsManifestConfig = initialXicmsManifestConfig;
  let manifestTimerId = null;
  // launchFlag:   --nodeDataRefreshInterval
  // configFlag:   --mqttHost, --propertyCode, --mqttUser, --mqttPassword, --showMqttLogging
  const manifestTimerFunc = ({ timerConfig, timerResetConfig, timerMainWindow, timerLogger }) => {
    manifestTimerId = setTimeout(() => {
      timerLogger.debug(`setupConfigInterval triggered`);// ${JSON.stringify({ config, argsConfig }, null, 2)}`);
      setupManifest({
        mainWindow: timerMainWindow,
        logger: timerLogger,
        // argsConfig stage 1 (run-ui.conf+defaults: post first getConfig, hosts filled out if possible, but likely no gxiEnv) ->
        currentConfig: timerConfig,
        // do I use timerConfig or do I use gxiEnvConfig?
        // timer config has actual current config data
        // gxiEnvConfig has the actual reset values I need
        resetConfig: timerResetConfig,
      }).then(({ updatedConfig, resetConfig }) => {
        const extendedConfigMatchesClient = (
          updatedConfig.mqttHost == cachedXicmsManifestConfig.mqttHost &&
          updatedConfig.mqttUser == cachedXicmsManifestConfig.mqttUser && 
          updatedConfig.mqttPassword == cachedXicmsManifestConfig.mqttPassword
        );
        //console.log(extendedConfigMatchesClient, extendedConfig, cachedConfig)
        if (!extendedConfigMatchesClient || !client?.connected) {
          timerLogger.debug(`mqtt config changed, re-connecting to mqtt...`);
          const closeMqtt = module.exports.getMqttClose();
          closeMqtt(() => {
            module.exports.setupMQTT({ mainWindow: timerMainWindow, updatedConfig, logger: timerLogger }) // module.exports.closeMqtt = module.exports.setupMqtt() occurs inside function
          });
        } else {
          timerLogger.debug(`mqtt config hasn't changed`);
        }
        // make sure future updates check against the newest value
        // rather than the one we were passed initially
        const nextResetConfig = resetConfig || timerResetConfig;
        cachedXicmsManifestConfig = updatedConfig;
        manifestTimerFunc({ timerConfig: updatedConfig, timerResetConfig: nextResetConfig, timerMainWindow, timerLogger });
      }).catch(() => {
        manifestTimerFunc({ timerConfig, timerResetConfig, timerMainWindow, timerLogger });
      })
    },
      module.exports.randomize(
        timerConfig.nodeDataRefreshInterval || 3600000, // Default 3600000 via lib/constants OPTIONS_DEFINITONS ingested by parseArguments, but putting this here just in case
        NEXT_POLLING_MIN_INTERVAL,
        NEXT_POLLING_VARIATION
      )
    );
  };
  manifestTimerFunc({ timerConfig: initialXicmsManifestConfig, timerResetConfig: resetConfig, timerMainWindow: mainWindow, timerLogger: configIntervalLogger });
  return () => {
    configIntervalLogger.debug('config interval cleanup called')
    if (manifestTimerId) clearTimeout(manifestTimerId);
  }
}

// # MQTT init
module.exports.setupMQTT = ({
  mainWindow,
  // argsConfig stage 4 (run-ui.conf+defaults+gxiEnv+generated defaults+xicms manfiest: manifest fetched via gxiEnv host, now hosts get updated based on XICMS manifest)
  updatedConfig,
  logger
}) => {
  const strFormat = (str, ...args2) => args2.reduce((s, v) => s.replace(/%\w/, `${v}`), str)

  const { offlineMode, mqttHost, roomId, propertyCode, mqttUser, mqttPassword, showMqttLogging } = (updatedConfig || {});
  if (offlineMode || !mqttHost || mqttHost === ' ') {
    // make sure closeMqtt still works if offline or if no mqttHost
    logger.debug(`mqtt not conecting due to offlineMode or blank mqttHost`);
    module.exports.closeMqtt = noOpCloseMqtt;
    return module.exports.closeMqtt;
  }
  const inRoomTopic = `GuestStatusIn/${roomId}/${propertyCode}`
  const cabinRestrictionsTopic = `GuestCabinRestrictions/${roomId}/${propertyCode}`
  //const cabinRestrictionsTopic = `GuestCabinRestrictions.${roomId}.${propertyCode}`
  // const doorEventTopic = `OceanInteractions`
  const topics = [
    inRoomTopic,
    cabinRestrictionsTopic,
    //doorEventTopic
  ]
  // it seems like there is a bug in RMQ MQTT handling (mqtt:// + QOS1 + random clientId)
  // for some reason this ends up spawning 0 consumer auto-delete queues that just end up
  // eating up all available memory as there are no consumers to consume the messages,
  // resulting in RMQ having millions of queued messages somehow (not sure how we are
  // getting so many messages about DnD / ServiceNow, this seems a bit suspicious).
  // this state shouldn't exist in RMQ, but I couldn't find where the bug in RMQ code was 
  // located, so I'm just covering up this RMQ bug by reducing the QOS to 0 (makes queues
  // non-durable) and using a static clientId, which hides the 0 consumer auto-delete
  // queues as the same device will use the same clientId (and therefore, the same queue 
  // name, RMQ names it's queue after the clientId). It seems like those 0 consumer 
  // auto-delete queues are an artifact of using a random clientId (default behavior)
  // and QOS1, as panel-app (using mosquitto uses a random clientId and QOS0) isn't seeing
  // the same behavior. (TV uses the same libary as doorpanel, mqtt.js, but uses the ws:// 
  // address instead, and also uses a static clientId). The static clientId is problematic
  // if you ever have two door panels with the same `args.roomId` (and in exm-leftnav2's case,
  // if two rooms ever have the same `cabinDescription['cabin-number']`, ie. if there are
  // two TVs in a room, or if we are debugging / locally, then this will impact the ship
  // TV or doorpanel as only one client can connect per clientId. this results in a 
  // disconnect / reconnect loop as both instances spin around each other trying to 
  // connect using the same clientId
  // tl;dr: don't remove clientId, it's hiding an RMQ bug (which might disappear if we use WS:// or QOS0)
  // its had to tell though, as the bug does not reproduce locally or in the lab,
  // I tried pretty hard to create the weird state we are seeing on ship
  // with the 0 consumer auto-delete queues, but was unable to with any normal failure mode
  // https://github.com/cmoniz-ocean/rabbitmq-mqtt-cluster/tree/feature/local-build
  // the only weird thing I saw was if you SIGKILL an RMQ node with clients attached,
  // then the clients don't get gracefully handed off to the other nodes.
  // my current theory is that the OOM on the panel is somehow involved with creating
  // these strange 0 consumer auto-delete queues, like maybe the queues are 
  // evidence of the OOM killer killing panel-ui over and over again and it's just
  // been hidden this whole time. but I looked at the RMQ code and I'm just
  // not sure how it's possible to get 0 consumer auto-delete queues using
  // MQTT https://github.com/rabbitmq/rabbitmq-server/blob/main/deps/rabbitmq_web_mqtt/src/rabbit_web_mqtt_handler.erl#L14
  // and if OOM is involved, we should probably take another look at the credentials
  // handling + prefetch.component.js. it uses a weird way to prefetch guest images,
  // but the prefetch logic is baked into the page transition logic, and I haven't
  // wanted to really modify it too much since the sequence of events isn't very clear,
  // but I suspect (from testing), when you use an invalid major/minor, it tries to prefetch
  // the profile image, fails, and then it keeps trying to prefetch the image or something
  // i haven't looked into it too much yet, but I'd guess that's likely the problematic part
  // https://seenaburns.com/debugging-electron-memory-usage/ I could also put in a memory profiler
  // but another one of the options is a really large message coming down from MQTT, 
  // ie. CREDENTIAL_REMOVE_ALL_EVENT, but I haven't seen any evidence around any of these
  // theries yet
  const clientId = `DoorP.${propertyCode}.${roomId}.${getMAC()}`//.${crypto.randomBytes(2).toString('hex')}` // DO NOT REMOVE
  let options = {
    username: mqttUser,
    password: mqttPassword,
    //clean: false,
    clientId, // DO NOT REMOVE
    //protocolId: 'MQIsdp',
    //protocolVersion: 3,
    log: showMqttLogging ? (msg, ...args) => logger.debug(`[mqttjs] ${strFormat(msg, ...args)}`) : void 0,
    reconnectPeriod: 30 * 1000 + (Math.random() * 15 * 1000), // default 1000, maybe try to reduce reconnect rate by waiting 30 seconds to retry instead of every second
    connectTimeout: 20 * 1000, // default 30 * 1000, this is too slow and it might be causing a lot of long hangign FIN_WAIT_1 
    keepalive: 30, // default 60, server will disconnect in 90 automatically thanks to MQTT 3.1.1
    queueQoSZero: false,
  }
  //logger.debug(`[MQTT] options: ${JSON.stringify(options)}`);
  try {
    client = mqtt.connect(mqttHost, options);
    // apparently none of this works, and OSX at least 
    // stays in FIN_WAIT_1 for about an hour regardless :\
    // maybe I should delay MQTT and stuff for a bit after
    // load to ensure we don't overwhelm the network resources
    // I think the max connections is like 8192
    // if we are doing 1 per second for an hour we hit 3600
    // so I think local resources are less of a concern then
    // the server resources that also likely aren't being released
    /*
    logger.warn(client.stream)
    client.stream.setKeepAlive(true, 30 * 1000)
    client.stream.setTimeout(40 * 1000)
    client.stream.on('timeout', () => {
      client.stream.destroy()
    })
    client.stream.on('connectionAttemptFailed', () => {
      client.stream.destroy()
    })
    client.stream.on('connectionAttemptTimeout', () => {
      client.stream.destroy()
    })
    */
    client.on('connect', () => {
      logger.debug(`[MQTT] Connected to broker: ${mqttHost}`)
      logger.debug(`[MQTT] clientId: ${client.options.clientId}`);
      client.stream && client.stream.setKeepAlive && client.stream.setKeepAlive(true, 30 * 1000);
      client.stream && client.stream.setNoDelay && client.stream.setNoDelay(true);
      client.subscribe(topics, { qos: 0 }, () => {
        logger.debug(`[MQTT] Subscribed to topics: ${JSON.stringify(topics)}`)
      })
    })
    client.on('message', (topic, message) => {
      try {
        const data = message.toString();
        const parsedData = JSON.parse(data);
        logger.debug(`[MQTT] New event for: ${topic}; data: ${JSON.stringify(parsedData)}`)
        if (topic === inRoomTopic) {
          mainWindow.webContents.send('MQTT_IN_ROOM_EVENT', parsedData);
        }
        if (topic === cabinRestrictionsTopic) {
          mainWindow.webContents.send('MQTT_CABIN_RESTRICTION_EVENT', parsedData);
        }
        // if (topic === doorEventTopic) {
        //  const { stateroom } = (parsedData || {});
        //  mainWindow.webContents.send('MQTT_DOOR_EVENT', parsedData);
        // }
      } catch (e) {
        logger.error('[MQTT] Failed to parse data on setupMQTT', e)
      }
    })
    client.on('offline', () => {
      logger.error(`[MQTT] Broker went offline, failed to connect to host: ${mqttHost}`)
    })
    client.on('error', (e) => {
      logger.error('[MQTT] Unexpected error with MQTT broker client.', e)
    })
    // todo: replace with closeMqtt
    // mainWindow.on('closed', () => {
    //   client.unsubscribe(topics, () => {
    //     client.end()
    //   })
    //   logger.flushLogs()
    // })
    // start closeMqtt define
    module.exports.closeMqtt = (callback = () => {}) => {
      logger.debug(`mqtt cleanup called ${mqttHost}`)
      let disconnected = false
      try {
        // use force=false so mqtt.js waits for proper DISCONNECT/ACK before closing the socket
        client.end(false, () => {
          logger.debug(`gracefully disconnected from MQTT`)
          //logger.flushLogs();
          disconnected = true
          callback()
        })
        // Using force=false performs a graceful MQTT disconnect and ends the TCP socket cleanly.
        // This helps ensure both ends exchange FIN/ACK properly.
        // If this process stalls (e.g., broker slow or unresponsive), the client may remain in CLOSE_WAIT
        // unless the socket is eventually closed or destroyed.
        setTimeout(() => {
          try {
            logger.warn(`mqtt cleanup took longer than 5 seconds ${mqttHost}...`)
            if (disconnected) {
              logger.warn('mqtt client.end called but process has not yet exited?');
              return;
            }
            logger.warn('attempting to close mqtt socket')
            client.end(true);
            /*
            if (client && client.stream && !client.stream.destroyed) {
              client.stream.destroy(); // kill the socket to resolve lingering CLOSE_WAIT
            }
            */
          } catch (e) {
            logger.error(`error destroying mqtt socket`, e);
          }
          logger.warn('mqtt socket close complete, calling closeMqtt callback');
          callback()
        }, 5000)
      } catch (error) {
        logger.debug(`setupMQTT close failure ${mqttHost} ${error}`)
        callback()
      }
    };
    // end closeMqtt define
    return module.exports.closeMqtt;
  } catch (e) {
    logger.error(`[MQTT] Failed to connect to broker ${mqttHost} with options:`, options, e);
    const closeMqtt = module.exports.getMqttClose()
    return closeMqtt;
  }
}
