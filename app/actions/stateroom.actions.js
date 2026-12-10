import logger from 'exm-logger'
import config from 'exm-config'
import * as actionTypes from './actionTypes.js'

import { selectThemeModelsByKey, selectIsSanctuaryCabin } from './manifest.actions.js'

import XosService from '../services/xosService.js'
import LxAppsService from '../services/lxAppsService.js'

import { preloadImage } from '../lib/preload-image.js'

export const fetchPersonalDetails = () => {
  return (dispatch, getState) => {
    const guests = getState().stateroom.guests;
    if (!guests.length) {
      logger.debug(`no guests to fetch fetchPersonalDetails`)
      return
    }
    // i could probably just dispatch after the fetch,
    // but since I want to reset this every time so we don't have
    // stale userIds in here, I'm just going to collect them
    const fetchGuestsDetails = guests.map(({ uiid }) => {
      return XosService.fetchPersonalDetails(uiid).then((data) => {
        return { uiid, data }
      }).catch(() => null)
    })
    return Promise.all(fetchGuestsDetails).then((guestDetailsMap) => {
      const personalDetailsByUiid = (guestDetailsMap || []).filter(x => x).reduce((collector, { uiid, data }) => {
        const originalProfileImage = data['profile-image'];
        const profileImage = config.enableSecurityPhotoDisplay ? `${originalProfileImage}`.replace('/profile', '/security') : originalProfileImage;
        preloadImage(profileImage)
        return {
          ...collector,
          [uiid]: data,
        }
      }, {})
      dispatch({
        type: actionTypes.PERSONAL_DETAILS_BY_UIID,
        payload: personalDetailsByUiid,
      })
    })
  }
}

export const fetchGuestEntitlements = () => {
  return (dispatch, getState) => {
    const { guests } = getState().stateroom
    // TODO
    const themeModelsByThemeKey = selectThemeModelsByKey(getState());
    const isSanctuaryCabin = selectIsSanctuaryCabin(getState());

    if (!guests.length) {
      logger.debug(`no guests to fetch fetchGuestEntitlements`)
      return
    }
    // i could probably just dispatch after the fetch,
    // but since I want to reset this every time so we don't have
    // stale userIds in here, I'm just going to collect them
    const fetchEntitlements = guests.map(({ uiid }) => {
      return LxAppsService.fetchGuestEntitlements(uiid).then((resp) => {
        return { uiid, resp }
      }).catch(() => null)
    })
    return Promise.all(fetchEntitlements).then((guestEntitlementsMap) => {
      const ssvByUiid = (guestEntitlementsMap || []).filter(x => x).reduce((collector, { uiid, resp }) => {
        const ssvList = (resp?.data?.entitlements || []).reduce((collector2, { prepaidSsv, sku }) => {
          const themeIdBase = (prepaidSsv && `ssv_${prepaidSsv}`) || (sku && `sku_${sku}`);
          const hasTheme = themeModelsByThemeKey[themeIdBase];
          if (!hasTheme) return collector2;
          return [...collector2, themeIdBase];
        }, [])
        if (!ssvList.length) return collector
        return {
          ...collector,
          [uiid]: ssvList, //uiidSsvs
        }
      }, {});
      //console.log(themeModelsByThemeKey);
      const defaultBackgroundCollection = themeModelsByThemeKey?.[`default${isSanctuaryCabin ? `_sanctuary` : ''}`]?.['background_collection'] || []
      const entitlementBgVideosByOceanId = (guestEntitlementsMap || []).filter(x => x).reduce((collector, { uiid, resp }) => {
        //console.log(resp);
        // we use ssv[0] to figure out themeId so just use .find
        const uiidBackgroundCollection = (resp?.data?.entitlements || []).find(({ prepaidSsv, sku }) => {
          const backgroundCollection = (
            themeModelsByThemeKey?.[`ssv_${prepaidSsv}${isSanctuaryCabin ? `_sanctuary` : ''}`]?.['background_collection'] ||
            themeModelsByThemeKey?.[`sku_${sku}${isSanctuaryCabin ? `_sanctuary` : ''}`]?.['background_collection']
          );
          //console.log(backgroundCollection);
          return backgroundCollection
        }) || defaultBackgroundCollection;
        //console.log(uiidBackgroundCollection);
        return {
          ...collector,
          [uiid]: uiidBackgroundCollection, //uiidSsvs
        }
      }, {})
      //console.log(entitlementBgVideosByOceanId)
      const payload = {
        entitlementBgVideosByOceanId,
        ssvByUiid,
      }
      dispatch({
        type: actionTypes.ENTITLEMENT_BG_VIDEOS_BY_OCEANID,
        payload,
      })
    })
  }
}