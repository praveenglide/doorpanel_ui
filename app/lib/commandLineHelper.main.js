const commandLineArgs = require('command-line-args')
const { LOG_LEVELS, DEFAULT_LOG_LEVEL, OPTION_DEFINITIONS } = require('./constants.js')

module.exports = {
  /**
   * returns mapped arguments
   * --logDir=/tmp/something --authToken="Bearer aaaa-aaa-bbbbb" --roomId=C407 --forceMockData
   * will be converted to:
   * {
   *   "logDir"          : "/tmp/something",
   *   "authToken"       : "Bearer aaaa-aaa-bbbbb",
   *   "roomId"          : "C407",
   *   "forceMockData"   : true
   * }
   *
   * @returns {object}
   */
  parseArguments: () => {
    const args = commandLineArgs(OPTION_DEFINITIONS, { partial: true })
    //console.log('args', JSON.stringify(args, null, 2), JSON.stringify(OPTION_DEFINITIONS, null, 2))

    /*
    if ( !LOG_LEVELS.hasOwnProperty((args.consoleLogLevel || '').toUpperCase()) ) {
      args.consoleLogLevel = DEFAULT_LOG_LEVEL
    }

    if ( !LOG_LEVELS.hasOwnProperty((args.fileLogLevel || '').toUpperCase()) ) {
      args.fileLogLevel = DEFAULT_LOG_LEVEL
    }

    if ( !LOG_LEVELS.hasOwnProperty((args.elkLogLevel || '').toUpperCase()) ) {
      args.elkLogLevel = DEFAULT_LOG_LEVEL
    }
    */

    return args
  }
}
