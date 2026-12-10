const logger = window.electronAPI?.logger || console;
// imageCache.js

const imageCache = {}; // In-memory cache

/**
 * Preload an image and store it in cache with optional expiration.
 * @param {string} src - Image source URL.
 * @param {number} cacheTime - Cache time in milliseconds. Default is 5 minutes.
 * @returns {Promise} Resolves when the image is preloaded.
 */
export const preloadImage = (src, cacheTime = 5 * 60 * 1000) => {
  return new Promise((resolve, reject) => {
    //logger.debug(`preloadImage ${src}`);
    const now = Date.now();

    // Check if the image is already in cache and not expired
    if (imageCache[src] && now < imageCache[src].expiry) {
      resolve(src);
    } else {
      logger.debug(`preload-image preloadImage ${src}`);
      fetch(src).then(() => {
        imageCache[src] = {
          img, // Store the image object
          expiry: now + cacheTime, // Set the expiration time
        };
        resolve(src);
      }).catch((e) => {
        logger.debug(`failed to fetch ${src}`);
        reject(src);
      });
      /*
      const img = new Image();
      img.onerror = (errorEvent) => {
        reject(src)
      };
      img.onload = () => {
        imageCache[src] = {
          img, // Store the image object
          expiry: now + cacheTime, // Set the expiration time
        };
        resolve(src);
      };
      img.src = src;
      */
    }
  }).catch((imgUrl) => {
    // apparently onerror above still causes the promise to be rejected
    logger.warn(`failed to preload ${imgUrl}`)
  });
};
