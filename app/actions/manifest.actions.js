import config from 'exm-config'
import i18n from 'exm-i18n'
import { createSelector } from 'reselect'
import logger from '../lib/logger'
import * as actionTypes from './actionTypes'
import XicmsService, { collectionIdToMediaUrlObjFromManifestCollection } from '../services/xicmsService'

import { preloadImage } from '../lib/preload-image'
import { prefetchImages } from './prefetch.actions'

import ManifestMock from '../services/mocks/manifest.json'
import XicmsMock from '../services/mocks/xicms.json'

if (config.forceMockData) {
  XicmsService.fetchManifest = () => Promise.resolve(ManifestMock);
  XicmsService.fetchCollection = () => Promise.resolve(XicmsMock);
}

const selectFontObjArray = (state) => {
  const serviceEndpointsAndAttributes = state.manifest.serviceEndpointsAndAttributes;
  const fontObjArray = (serviceEndpointsAndAttributes || []).filter(({ name: attributeName, value: attributeValue }) => {
    const isFont = attributeName.startsWith('font_');
    return isFont;
  });
  return fontObjArray;
}

// todo: fetchFont
// fetches the font unless it's already in redux in which case it skips to reduce overhead
// fonts aren't included as part of any collections so we have to fetch the content items individually
const fetchFonts = () => {
  return (dispatch, getState) => {
    logger.debug('fetchFonts');
    const fontObjArray = selectFontObjArray(getState());
    const fontFetches = (fontObjArray || []).map(({ name: fontName, value: fontId }) => {
      return XicmsService.fetchCollection({ config, id: fontId, logger }).then((fontData) => {
        logger.debug('fetchFonts complete');
        const fontPath = fontData?.data?.ttf_file?.path || '';
        const fontUrl = `${config.xicmsHost}${fontPath}`;
        //console.log(fontName, fontUrl);
        const payload = {
          fontName,
          fontUrl,
        };
        dispatch({ type: 'FONT_URL_LOADED', payload });
      });
    });
    return Promise.all(fontFetches);
  }
}

// new
// todo: we no longer try to create a collectionIdToMedaiUrlObjFromManifestCollection
// instead we'll do selectors down at the component level based on what we have in redux
export const fetchManifestAction = () => {
  return (dispatch, getState) => {
    config.mediaUrlHost = config.forceMockData ? config.dirname : config.xicmsHost
    //console.log('fetchManifest');
    logger.debug(`fetchManifestAction: mediaUrl ${config.mediaUrlHost}`);
    return XicmsService.fetchAndProcessManifest({ config, logger })
      .then((manifestPayload) => {
        logger.debug('fetchManifestAction: complete');
        // set i18n.locale
        const { defaultLanguage, manifestCollection } = (manifestPayload || {});
        logger.debug(`fetchManifest defaultLanguage ${defaultLanguage} ${config.translationsLanguage} ${manifestCollection.id}`);
        if (!config.translationsLanguage && defaultLanguage) {
          i18n.locale = defaultLanguage;
        }
        return manifestPayload;
      }).then((xicmsData2) => {
        // update redux state
        dispatch({
          type: actionTypes.LOAD_XICMS_DATA2,
          payload: xicmsData2,
        });
      })
      .then(() => {
        // fetch fonts
        dispatch(fetchFonts());
      })
      .then(() => {
        // Prefetch images after manifest loads
        return (dispatch, getState) => {
          const state = getState()
          dispatch(prefetchImages(state.credentials, state.manifest))
        }
      })
      .catch((error) => {
        logger.warn(`fetchManifestAction: error ${error}`)
        dispatch(offlineModeManifest())
        return Promise.reject(error)
      })
  }
}

export function offlineModeManifest() {
  return function (dispatch) {
  }
}


export const selectIsSanctuaryCabin = (state) => {
  if (Number(config.sanctuaryClassCabinIdentificationMethod) === 1) {
    const sanctuaryClass = state.cabin?.['cabin-attributes-lst']?.[0]?.['sanctuary-class'];
    return sanctuaryClass === true || sanctuaryClass === 'true';
  }

  const category = state.cabin?.['cabin-attributes-lst']?.[0]?.category;
  const sanctuaryCategories = (config.sanctuaryCategories || '').split(',').map(sanctuaryCategory => sanctuaryCategory.trim());
  return category != null && sanctuaryCategories.includes(category);
};

export const selectThemeModelsByKey = (state) => state.manifest.themeModelsByThemeKey;
const selectSsvByUiid = (state) => state.stateroom.ssvByUiid;
const selectThemeSsv = createSelector(
  [selectSsvByUiid],
  (ssvByUiid) => {
    const themeId = Object.values(ssvByUiid).find((ssvList) => {
      return ssvList[0];
    });
    return themeId;
  }
)

export const selectEnabledThemeKey = createSelector(
  [selectIsSanctuaryCabin, selectThemeSsv],
  (isSanctuaryCabin, ssvThemeId) => {
    const rootThemeKey = ssvThemeId || 'default';
    const baseThemeKey = `${rootThemeKey}${isSanctuaryCabin && '_sanctuary'}`;
    return baseThemeKey;
  }
);

export const selectGetThemeAsset = createSelector(
  [selectThemeModelsByKey, selectIsSanctuaryCabin, selectThemeSsv],
  (themeModelsByKey, isSanctuaryCabin, ssvThemeId) => {
    const getThemeAsset = (assetName, options) => {
      const { isLarge, orSmall } = (options || {});
      const rootThemeKey = ssvThemeId || 'default';
      // [isSanctuaryCabin][isLarge]
      const defaultAssetHash = {
        true: {
          true: themeModelsByKey?.[`default_sanctuary_large`]?.[assetName],
          false: themeModelsByKey?.[`default_sanctuary`]?.[assetName],
        },
        false: {
          true: themeModelsByKey?.[`default_large`]?.[assetName],
          false: themeModelsByKey?.[`default`]?.[assetName],
        }
      }
      // [isSanctuaryCabin][isLarge]
      const themeAssetHash = {
        true: {
          true: themeModelsByKey?.[`${rootThemeKey}_sanctuary_large`]?.[assetName],
          false: themeModelsByKey?.[`${rootThemeKey}_sanctuary`]?.[assetName],
        },
        false: {
          true: themeModelsByKey?.[`${rootThemeKey}_large`]?.[assetName],
          false: themeModelsByKey?.[`${rootThemeKey}`]?.[assetName],
        }
      }
      const baseThemeAsset = themeAssetHash[`${!!isSanctuaryCabin}`][`${!!isLarge}`];
      // TODO: basically we need to use baseThemeAsset more,
      // we should be using the theme asset then the default asset for some of the merging
      // ie. defaultSanctuaryLargeAssets falls back to themeAssetHash first then defaultAssetHash
      const defaultSanctuaryLargeAsset = themeAssetHash['true']['true'] || defaultAssetHash['true']['true'];
      const defaultSanctuaryAsset = themeAssetHash['true']['false'] || defaultAssetHash['true']['false'];
      const defaultLargeAsset = themeAssetHash['false']['true'] || defaultAssetHash['false']['true'];
      const defaultAsset = themeAssetHash['false']['false'] || defaultAssetHash['false']['false'];
      // [isSanctuaryCabin][isLarge]
      const fallbackAssetHash = {
        true: {
          true: (defaultSanctuaryLargeAsset || defaultLargeAsset),
          false: (defaultSanctuaryAsset || defaultAsset),
        },
        false: {
          true: (defaultLargeAsset),
          false: (defaultAsset),
        }
      };
      const fallbackAssets = fallbackAssetHash[`${!!isSanctuaryCabin}`][`${!!isLarge}`];
      const orSmallFallbackAsset = orSmall ? (defaultAsset) : void 0; // default_large falls back to default (orSmall)
      //console.log(assetName, isLarge, rootThemeKey, baseThemeKey, selectedThemeKey, rootThemeAsset, baseThemeAsset, selectedThemeAsset, themeModelsByKey);
      const themeAsset = (
        baseThemeAsset || 
        fallbackAssets ||
        orSmallFallbackAsset
      );
      return themeAsset;
    }
    return getThemeAsset;
  }
)
