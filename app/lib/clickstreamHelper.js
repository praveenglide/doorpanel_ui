// this file is basically just used for helper functions now

module.exports.createApiErrorObject = (error) => {
  return {
    actiontype: 'error',
    source: `api ${error.errorType}`,
    error_desc: JSON.stringify(error.message),
    error_title: `${error.url} (${error.statusCode})`,
  }
}

module.exports.createUncaughtExceptionObject = (error) => {
  return {
    actiontype: 'error',
    source: 'JS Uncaught Exception',
    error_desc: error.stack,
    error_title: error.message,
  }
}
