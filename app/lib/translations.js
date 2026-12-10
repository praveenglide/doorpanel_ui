/*
Copyright notice:

Xevo Application Library
Copyright © 2017 Xevo Inc.
Patents Pending
All rights reserved.
This file contains confidential and proprietary information of Xevo Inc.
Unauthorized reproduction or distribution of this document is strictly prohibited.
Xevo Inc.
Website: www.xevo.com
Email: info@xevo.com
*/

import i18n from 'exm-i18n'
import config from 'exm-config'
import logger from 'exm-logger'

export const registerTranslationsFromFile = () => {
  logger.debug('registerTranslationsFromFile');
  return window.electronAPI.getTranslationsFromFile()
    .then((translationsByLanguage) => {
      Object.entries(translationsByLanguage).forEach(([key, value]) => {
        // console.log(key, value);
        i18n.register(value, { locale: key });
      });
      logger.debug(`registerTranslationsFromFile translationsLanguage: ${config.translationsLanguage}`)
      i18n.locale = config.translationsLanguage // eg. 'en'
      return translationsByLanguage;
    })
    .catch((error) => {
      console.error(`registerTranslationsFromFile error registering translations: ${error}`);
      throw error;
    });
};