const moment = require('moment')
const mkdir = require('mkdirp')
const fs = require('fs')
const process = require('process');
const { app } = require('electron');
const { createLogger, ELKReporter, FileReporter, IPCReporter } = require('exm-logger')
const { DEFAULT_LOG_RETENTION, DEFAULT_LOG_LEVEL, LOG_BUFFER_SIZE, LOG_DIR } = require('./constants.js')

const LOG_RETENTION_INTERVAL = 60 * 60 * 1000 // per hour

module.exports.createEXMLogger = ({ args, uncaughtExceptionHandler }) => {
  const level = args.consoleLogLevel || DEFAULT_LOG_LEVEL;
  const bufferSize = args.logBufferSize || LOG_BUFFER_SIZE;
  const logDir = args.logDir || LOG_DIR;
  const logger = createLogger({
    level,
    bufferSize,
  })

  process.on('uncaughtException', (error) => {
    try {
      logger.fatal(`ERROR: Uncaught Exception: ${error}`);
      //logger.flushLogs();
      uncaughtExceptionHandler(error)
      fs.appendFileSync(`${logDir}/crash.log`, error.stack + '\n');
    } catch (e) { console.log('ERROR: uncaughtException' + e); }
  })

  process.on('unhandledRejection', (reason, promise) => {
    try {
      logger.error(`ERROR: Unhandled Promise Rejection ${reason}`);
      //logger.flushLogs();
    } catch (e) { console.log('ERROR: unhandledRejection' + e); }
  });

  app.on('child-process-gone', (event, details) => {
    logger.error(`ERROR: child-process-gone, subprocess exited details: 
      reason=${details.reason}
      type=${details.type}
      exitCode=${details.exitCode}
      exitCodeMeaning=${details.exitCode === null ? 'unknown' : details.exitCode}
      name=${details.name || 'unknown'}
      details=${JSON.stringify(details, null, 2)}
    `);
    const fatalReasons = ['oom', 'crashed', 'abnormal-exit', 'killed'];
    if (fatalReasons.includes(details.reason)) {
      if (details.type === 'GPU') {
        logger.warn('WARNING: GPU subprocess died, not exiting app');
      } else {
        logger.fatal('ERROR: Critical subprocess died — exiting app');
        //logger.flushLogs();
        setTimeout(() => process.exit(1), 5000);
      }
    }
  });

  return logger
}

module.exports.attachFileLogger = ({ config, logger }) => {
  logger.debug(`attachFileLogger: ${config.fileLogLevel}`);
  const logDir = config.logDir || LOG_DIR;
  try {
    mkdir.sync(logDir);

    // considering file save is slow on crash, I suspect file reporter as the RSS leak, which is weird
    logger.addReporter(fileReporter(config));
  } catch (e) {
    logger.error(`Unable to create log directory "${logDir}": ${e}`);
  }
  module.exports.startLogFileRetention({ config, logger });
};

module.exports.attachElkLogger = ({ config, logger }) => {
  const xiApiHost = config.xiApiHost || (config.gxiEnv ? `https://xi-api-gateway.${config.gxiEnv}.ocean.com:8443` : void 0);
  const offlineMode = config.offlineMode;

  logger.debug(`attachElkLogger ${config.elkLogLevel} ${xiApiHost} ${offlineMode}`);
  if ( xiApiHost && !offlineMode ) {
    logger.addReporter(elkReporter(config))
  }
};

module.exports.attachConsoleLogger = ({ config, logger, mainWindow }) => {
  logger.debug(`attachConsoleLogger ${config.consoleLogLevel}`)
  logger.addReporter(new IPCReporter({
    level: config.consoleLogLevel,
    mainWindow,
  }));
}

function elkReporterFormatter(level, message) {
  const timestamp = moment.utc().toISOString()

  return {
    componentName: 'door-panel-ui',
    timestamp,
    message,
    context: this.roomId,
    identifier: this.deviceId,
  }
}

function elkReporter(config) {
  const xiApiHost = config.xiApiHost || (config.gxiEnv ? `https://xi-api-gateway.${config.gxiEnv}.ocean.com:8443` : void 0);
  const elkLogLevel = config.elkLogLevel || DEFAULT_LOG_LEVEL;

  return new ELKReporter({
    name: 'door-panel-ui',
    level: elkLogLevel,
    url: `${ xiApiHost }/v1/logs`,
    formatter: elkReporterFormatter.bind(config)
  })
}

function fileReporter(config) {
  const logDir = config.logDir || LOG_DIR;
  const level = config.fileLogLevel || DEFAULT_LOG_LEVEL;
  const logFilename = () => `compass-door-ui-${moment().format('YYYY-MM-DD')}.log`

  return new FileReporter({
    filename: () => `${logDir}/${logFilename()}`,
    level,
    fs,
  })
}

module.exports.startLogFileRetention = ({ config, logger }) => {
  const raw = Number.parseInt(config.logRetentionHours, 10); // → NaN if not numeric
  const logRetentionHours = Number.isFinite(raw) && raw > 0 ? raw : DEFAULT_LOG_RETENTION;
  const logDir = config.logDir || LOG_DIR;

  setInterval(() => {
    try {
      const files = fs.readdirSync(logDir);
      files.forEach((file) => {
        if (!/compass-door-ui-\d{4}\-\d{2}\-\d{2}.log/.test(file)) {
          return;
        }

        const match = file.match(/\d{4}\-\d{2}\-\d{2}/)
        const diff = moment().diff(match[0], 'hours')

        if (diff < logRetentionHours) {
          return
        }

        try {
          fs.unlinkSync(`${logDir}/${file}`);
        } catch (e) {
          logger.error(`Unable to delete log file "${file}": ${e}`);
        }
      })
    } catch (e) {
      logger.error(`Unable to get list of files in "${logDir}": ${e}`);
    }
  }, LOG_RETENTION_INTERVAL)
}