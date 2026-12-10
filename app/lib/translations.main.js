const { ipcMain } = require('electron')
const fs = require('fs')
const { TRANSLATIONS_FILE_PATH } = require('../lib/constants.js');

module.exports.setupTranslations = ({ config, logger }) => {
  ipcMain.handle('getTranslationsFromFile', () => {
    const path = config.translationsFilePath || TRANSLATIONS_FILE_PATH;
    logger.debug(`loading translations from ${path}`);
    try {
      const fileExists = fs.existsSync(path);
      if (fileExists) {
        const data = fs.readFileSync(path, { encoding: "utf8" });
        // new, prepare for language switching once we get designs. make sure to add new strings to the offline translations
        const translationsByLanguage = data ? JSON.parse(data) : {};
        return translationsByLanguage;
      } else {
        logger.debug(`Could not find translation file at: ${path}`);
        return {};
      }
    } catch (error) {
      logger.error(`Error overriding translations. ${error}`);
      return {};
    }
  });
}