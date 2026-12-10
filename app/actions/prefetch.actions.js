import logger from 'exm-logger'
import config from 'exm-config'

import * as actionTypes from './actionTypes'
import { medallionGuestInfo } from './medallion.actions'

import { getDeviceId } from '../lib/messageHelper'

/**
 * Queue credentials that need their guest information fetched.
 * Filters out credentials that already have information loaded.
 * @param {Array} credentials - Array of credential objects
 * @returns {Function} Redux thunk
 */
export function queueCredentialsForPrefetch(credentials = []) {
  return function (dispatch, getState) {
    const state = getState()
    const currentQueue = state.prefetch?.queue || []

    // Find credentials without information
    const pendingCredentials = credentials
      .filter((credential) => !credential.information)
      .map((credential) => getDeviceId(credential))
      .filter((deviceId) => deviceId && !currentQueue.includes(deviceId))

    if (pendingCredentials.length === 0) {
      return
    }

    // Queue these credentials for prefetching
    dispatch({
      type: actionTypes.PREFETCH_CREDENTIALS_QUEUE,
      payload: pendingCredentials,
    })

    // Start processing the queue
    dispatch(processPrefetchQueue())
  }
}

/**
 * Process the prefetch queue by fetching guest info for each queued credential
 * Uses async iteration to avoid recursive dispatch stack buildup
 * @returns {Function} Redux thunk
 */
export function processPrefetchQueue() {
  return async function (dispatch, getState) {
    let state = getState()
    let queue = state.prefetch?.queue || []

    // Process queue items sequentially without recursion
    while (queue.length > 0) {
      const deviceId = queue[0]
      logger.debug(`Prefetching credential info for device: ${deviceId}`)

      try {
        // Fetch the guest information for this credential
        await dispatch(medallionGuestInfo())
      } catch (error) {
        logger.error(`Failed to prefetch credential info for device: ${deviceId}`, error)
      }

      // Always remove item from queue (success or failure) and continue with next
      dispatch({
        type: actionTypes.PREFETCH_CREDENTIALS_COMPLETE,
        payload: deviceId,
      })

      // Check queue state again for next iteration
      state = getState()
      queue = state.prefetch?.queue || []
    }
  }
}

/**
 * Prefetch images from the credentials list
 * @param {Array} credentials - Array of credential objects
 * @param {Object} manifest - Manifest object containing imageUrls
 * @returns {Function} Redux thunk
 */
export function prefetchImages(credentials = [], manifest = {}) {
  return function (dispatch) {
    const files = []
    const { default_img } = manifest.imageUrls || {}

    if (default_img) {
      files.push(default_img)
    }

    // Collect all profile images from credentials
    credentials.forEach((credential) => {
      const { information: data = {} } = credential

      if (data && data['profile-image']) {
        files.push(data['profile-image'])
      }
    })

    // Prefetch all images
    files.forEach((file) => {
      if (!file) {
        return
      }
      logger.debug(`prefetch.actions prefechImages ${file}`);
      fetch(file);
      /*
      const img = new Image()
      img.src = file
      img.onerror = () => {
        logger.error(`Failed to prefetch profile image: ${file}`)
      }
      */
    })
  }
}

/**
 * Clear the prefetch queue (useful on logout/reset)
 * @returns {Object} Action object
 */
export function clearPrefetchQueue() {
  return {
    type: actionTypes.PREFETCH_CREDENTIALS_COMPLETE,
    payload: '__CLEAR_ALL__',
  }
}
