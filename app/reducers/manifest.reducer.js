import i18n from 'exm-i18n'
import config from 'exm-config'

import initialState from './initialState.js'
import logger from '../lib/logger.js'
import * as actionTypes from '../actions/actionTypes.js'

export default function manifest(state = initialState.manifest, action) {
  switch (action.type) {
    case actionTypes.LOAD_XICMS_DATA2: {
      const {
        textTranslations,
        manifestCollection,
        serviceEndpointsAndAttributes,
        themeModelsByThemeKey,
        imageUrls,
      } = action.payload;
      //logger.debug(`LOAD_XICMS_DATA2: ${JSON.stringify(textTranslations, null, 2)}`)
      const missingTranslations = {};
      Object.entries(textTranslations).forEach(([locale, { labels }]) => {
        const keyValueObj = (labels || []).reduce((collector, label) => {
          const { name, value } = label
          if (!value && !i18n.translate(name)) {
            //logger.debug(`LOAD_XICMS_DATA2: ${locale} ${name} has no value`)// ${JSON.stringify(label)}`)
            missingTranslations[locale] = [...(missingTranslations[locale] || []), name];
          }
          const { text } = (value || {})
          return {
            ...collector,
            [name]: text,
          };
        }, Object.create(null));
        //console.log('i18n.register', locale, keyValueObj);
        //console.log('offlineVerbiage', config.forceOfflineVerbiage, config.showSweepsEnroll)
        if (config.forceOfflineVerbiage !== true) i18n.register(keyValueObj, { locale });
      });
      if (Object.keys(missingTranslations).length > 0) logger.debug(`LOAD_XICMS_DATA2 file+xicms manifest missing translations: ${JSON.stringify(missingTranslations, null, 2)}`)
      return {
        ...state,
        manifestCollection,
        serviceEndpointsAndAttributes,
        themeModelsByThemeKey,
        imageUrls,
      };
    }
    case 'FONT_URL_LOADED': {
      const {
        fontName,
        fontUrl,
      } = action.payload;
      return {
        ...state,
        fontUrlByFontName: {
          ...state.fontUrlByFontName,
          [fontName]: fontUrl,
        }
      }
    }
    default:
      return state;
  }
}
