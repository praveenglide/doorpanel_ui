const config = require('exm-config');

const httpRequest = require('./httpRequest');
const { axiosInstance, processAxios, generateAuthToken, hasAuthTokenExpired } = httpRequest;

const getMediaUrlFromContentModel = (contentModel, defaultLanguage = config.defaultLanguage) => {
  const { id } = (contentModel || {});
  const ci1 = contentModel.data.localizations[defaultLanguage] || {};
  const ci2 = contentModel.data.localizations[contentModel.data.default_language] || {};
  const mergedContentModel = { ...ci1, ...ci2 };
  const { title, source } = (mergedContentModel || {});
  const { path, data, type } = (source || {});
  const { media_url, duration } = (data || {});
  const { hls, mpegdash, raw } = (media_url || {});
  const mu = mpegdash || path;
  if (!mu || !path || !title) return null;
  const mediaUrl = /*mpegdash ||*/ `${config.mediaUrlHost}${path}`;
  return { id, title, mediaUrl, type, duration };
}

module.exports.collectionIdToMediaUrlObjFromManifestCollection = ({ manifestCollection, collectionId }) => {
  const currentCollection = Object.values(manifestCollection?.references || {}).find((contentModel) => contentModel.id === collectionId);
  if (!currentCollection) return [];
  const mediaUrlObj = (currentCollection.data?.contentList || []).reduce((collector, { idref }) => {
    const contentModel = manifestCollection.references[idref];
    const { title, mediaUrl, type } = (getMediaUrlFromContentModel(contentModel) || {});
    if (!mediaUrl) return collector;
    const mediaUrlObj = { title, type, mediaUrl }
    return [
      ...collector,
      mediaUrlObj
    ];
  }, []);
  return mediaUrlObj;
};

module.exports.collectionToMediaUrlObj = (collection, references) => {
  const mediaUrlObj = Object.values(references || collection?.references || {}).reduce((collector, contentModel) => {
    const { id, title, mediaUrl, type } = (getMediaUrlFromContentModel(contentModel) || {});
    if (!mediaUrl) return collector;
    const mediaUrlObj = { id, title, type, mediaUrl };
    return [
      ...collector,
      mediaUrlObj
    ];
  }, []);
  return mediaUrlObj;
};

module.exports.modelToMediaUrlObj = ({ themeModel, manifestCollection, defaultLanguage, idref }) => {
  const mediaUrlObj = (themeModel?.data?.attributes || []).reduce((collector, obj) => {
    const { name: attributeName, value: attributeValue } = obj;
    const themeModelAttributeItem = (manifestCollection?.references || {})[attributeValue];
    if (!themeModelAttributeItem) {
      return {
        ...collector,
        [attributeName]: attributeValue,
      }
    }
    const modelCollection = this.collectionIdToMediaUrlObjFromManifestCollection({ manifestCollection, collectionId: attributeValue });
    const themeModelMediaUrl = getMediaUrlFromContentModel(themeModelAttributeItem, defaultLanguage);
    const mediaUrlOrCollectionArray = themeModelMediaUrl?.mediaUrl || modelCollection;
     return {
       ...collector,
      [attributeName]: mediaUrlOrCollectionArray,
     }
  }, { idref });
  return mediaUrlObj;
};

// ah, that's right I wanted to fetch the manifest at least
// once in main.js in order to pull the mqttHost/mqttUser/mqttPassword
// from the manifest since @Sachin probably doesn't want to have
// to edit all the run-ui.conf in all the panels 
// when it comes time to upgrade rabbitmq
// for the connection problems, whatever is causing the 408 responses here
// https://gxicloud.slack.com/archives/C02SF712PA5/p1729462532153669?thread_ts=1729439038.901239&cid=C02SF712PA5
// looks like it might be a cause. though one of the XS mqtt's is also
// returning behavior that looks similar to what we saw on ship
// nc 1883 works, admin panel via http works, but MQTT connections don't get
// responded to properly
module.exports.fetchManifest = ({ config, logger }) => {
  const headers = {
    'authorization': httpRequest.authToken,
    'x-xos-device-id': config.deviceId,
    'x-xos-platform': 'doorlock',
    'accept-language': 'en',
  };
  const url = `${config.xosHost}/apps/DoorPanel-0.20.0/manifests/door_panel2?inlineReferences`;
  logger.debug(`fetchManifest: ${url}`);
  const options = {
    // we fetch the content by ID to get all the translations
    url,
    method: 'GET',
    headers: headers
  };
  //console.log('CODY fetchManifest', options)
  //console.log(options.url);
  return axiosInstance.request(options).then(processAxios);
};

module.exports.fetchCollection = ({ config, id, depth = 3, logger }) => {
  //console.log('CODY fetchCollection', id, config)
  //const url = `${config.xicmsHost}/v2/public/content/${id}?depth=${depth}&cachebuster=${encodeURIComponent(new Date().toISOString())}`; //.replace(/^(.*):.*:.*/, '$1'))}`,
  const url = `${config.xicmsHost}/v2/public/content/${id}?depth=${depth}&cachebuster=${encodeURIComponent(new Date().toISOString())}`;
  logger.debug(`fetchCollection: ${url}`);
  // TODO: cachebuster needed?
  const options = {
    url,
    method: 'GET'
  }
  return axiosInstance.request(options).then(processAxios);
};

module.exports.fetchGxiEnv = ({ currentConfig, logger }) => {
  // todo: integrate https://xicms-exm-svc.ocean.com/v2/public/env/config/code
  const url = `${ currentConfig.xicmsHost || 'https://xicms-exm-svc.ocean.com' }/v2/public/env/config/code`;
  logger.debug(`fetchGxiEnv url: ${url}`);
  const options = {
    url,
    method: 'GET',
  }
  return axiosInstance.request(options).then(processAxios).then((gxiEnv) => {
    logger.debug(`fetchGxiEnv result: ${gxiEnv}`);
    return `${gxiEnv || ''}`.toLowerCase();
  }).catch((error) => {
    logger.debug(`fetchGxiEnv failure: ${error}`);
    return ''
  });
}

module.exports.ensureAuthToken = ({ config, logger }) => {
  if (!httpRequest.authToken || hasAuthTokenExpired()) {
    logger.debug(`ensureAuthToken: ${httpRequest.authToken ? 'token expired, regenerating...' : 'authToken not found, regenerating...'}`);
    return generateAuthToken({ config, logger });
  }
  return Promise.resolve();
}

module.exports.fetchAndProcessManifest = ({ config, logger }) => {
  logger.debug(`fetchAndProcessManifest`);
  return module.exports.ensureAuthToken({ config, logger })
    .then(() => module.exports.fetchManifest({ config, logger }))
    .then((manifest) => {
      //console.log('manifest', manifest);
      const manifestCollectionId = manifest.pages.id;
      logger.debug(`fetchAndProcessManifest: fetching manifest ${manifestCollectionId}`)
      // 0C08C7E818599F83125DCFB43C659C38
      // https://remote-xicms-exm-svc.xs.ocean.com/admin/content/#0C08C7E818599F83125DCFB43C659C38
      return module.exports.fetchCollection({ config, id: manifestCollectionId, logger });
    })
    .then((manifestCollection) => {
      //console.log('CODY manifestCollection', manifestCollection)
      const defaultLanguage = config.translationsLanguage || manifestCollection.data.default_language || 'en';
      const themeModelsByThemeKey = (manifestCollection.data.contentList || []).reduce((collector, { idref }, i) => {
        const themeModel = manifestCollection.references[idref];
        if (!themeModel) return collector;
        const themeMediaUrls = this.modelToMediaUrlObj({ themeModel, manifestCollection, defaultLanguage, idref });
        const themeKey = themeMediaUrls['theme_key'] || i;
        return {
          ...collector,
          [themeKey]: themeMediaUrls,
        };
      }, {});
      const manifestModel = manifestCollection.references[Object.values(themeModelsByThemeKey)?.[0]?.idref];
      const textTranslations = (manifestModel?.data?.localizations || {});
      const serviceEndpointsAndAttributes = (manifestModel?.data?.attributes || {});
      // legacy imageCollection
      const imagesCollection = Object.values(manifestCollection.references).find((contentModel) => contentModel?.data?.localizations?.en?.title === (config.themeKey ? `images_collection_${config.themeKey}` : 'images_collection'));
      const imageMediaObj = this.collectionToMediaUrlObj(imagesCollection, manifestCollection.references);
      const imageMediaObjById = (imageMediaObj || []).reduce((collector, { id, mediaUrl }) => {
        return {
          ...collector,
          [id]: mediaUrl,
        }
      }, {})
      const legacyImageUrls = (serviceEndpointsAndAttributes || []).reduce((collector, { name: attributeKey, value: attributeValue }) => {
        const imageMediaUrlById = imageMediaObjById[attributeValue];
        if (imageMediaUrlById) {
          return {
            ...collector,
            [attributeKey]: imageMediaUrlById,
          }
        }
        return collector;
      }, {});
      const v3ImageUrls = (imageMediaObj || []).reduce((collector, { title, mediaUrl }) => {
        return {
          ...collector,
          [title]: mediaUrl,
        }
      }, {});
      const imageUrls = {
        ...v3ImageUrls,
        ...legacyImageUrls,
      };
      const manifestPayload = {
        manifestCollection,
        themeModelsByThemeKey,
        defaultLanguage,
        textTranslations,
        serviceEndpointsAndAttributes,
        imageUrls,
      };
      return manifestPayload;
    });
};
