// const logger = remote.getGlobal('logger'), we don't do this anymore since accessing the getGlobal proxy slows down the app
const logger = window.electronAPI?.logger || console;

module.exports = logger