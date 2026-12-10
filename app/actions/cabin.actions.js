import moment from 'moment'
import config from 'exm-config'

import logger from '../lib/logger'
import XosService from '../services/xosService'
import LocationService from '../services/locationService'
import * as actionTypes from './actionTypes'

export function toggleOccupancy(data) {
  return function (dispatch) {
    //const isCommonRoom = getIsCommonRoom({ logger, config });
    //if (isCommonRoom) return;
    dispatch({ type: actionTypes.TOGGLE_STATEROOM_OCCUPANCY, data })
  }
}

export const getIsCommonRoom = ({ logger, config }) => {
  try {
    const {
      commonRoomIdRegex,
      roomId,
      //hideDndControls,
      //hideHousekeepingControls
    } = config;
    const commonRoomIdRegexTest = new RegExp(commonRoomIdRegex);
    const isCommonRoomByName = !!commonRoomIdRegex && commonRoomIdRegexTest.test(roomId || '');
    //const isCommonRoomByConfig = (hideDndControls && hideHousekeepingControls);
    const isCommonRoom = isCommonRoomByName;// || isCommonRoomByConfig;
    logger.debug(`getIsCommonRoom: ${isCommonRoom}`);
    return isCommonRoom;
  } catch (e) {
    logger.debug(`getIsCommonRoom: error ${e}`);
    return false;
  }
}

export function getUsersLocation() {
  return function (dispatch, getState) {
    const isCommonRoom = getIsCommonRoom({ logger, config });
    if (isCommonRoom) return;
    const state = getState()
    const userIds = state.stateroom && state.stateroom.guests && state.stateroom.guests.map((user) => {
      return user.uiid
    })
    return LocationService.getUsersLocation2(userIds)
      .then((objectResponse) => {
        const response = Object.values(objectResponse);
        if (response && response.length) {
          logger.debug(`[OCCUPANCY] Initial location for guests added: ${JSON.stringify(response)}`)
          response.map((item) => {
            dispatch(toggleOccupancy(item));
          })
        }
      })
      .catch((error) => {
        logger.warn(`Error getting users location for ${userIds}: ${JSON.stringify(error)}`)
      })
  }
}

// v2 i guess? - cody
export const selectDoNotDisturb = state => state.stateroom.isDoNotDisturb;
export const selectServiceRoomRequested = state => state.stateroom.isServiceRoomRequested;
export const selectEditMode = state => state.stateroom.editMode;
export const selectCabinVersion = state => state.cabin['cabin-version'] || config.cabinVersion;
export const selectIsWheelchairAccessible = state => state.cabin?.['cabin-attributes-lst']?.[0]?.['wheelchair-accessible'] === 'Y';
export const selectIsAdaCabin = state => {
  const { adaCabin, enableAdaCabinWheelchairAccessible } = config;
  const wheelchairAccessibleIsAdaCabin = selectIsWheelchairAccessible(state);
  const isAdaCabin = !enableAdaCabinWheelchairAccessible ? adaCabin : wheelchairAccessibleIsAdaCabin;
  return isAdaCabin;
};
export const selectIsAdaCabinButton = state => {
  const { adaCabinButton, disableAdaCabinButtonWheelchairAccessible } = config;
  const wheelchairAccessibleIsAdaCabin = selectIsWheelchairAccessible(state);
  const isAdaCabinButton = disableAdaCabinButtonWheelchairAccessible ? adaCabinButton : wheelchairAccessibleIsAdaCabin;
  return isAdaCabinButton;
};
export const setEditMode = (value) => (dispatch, getState) => {
  const editMode = selectEditMode(getState());
  if (editMode !== value) logger.debug(`setEditMode: ${value}`);
  dispatch({
    type: actionTypes.SET_EDIT_MODE, data: value
  });
}
export const toggleDoNotDisturb = () => (dispatch, getState) => {
  const newDoNotDisturb = !selectDoNotDisturb(getState());
  const editMode = selectEditMode(getState());
  logger.debug(`toggleDoNotDisturb: Pressed ${newDoNotDisturb}`);
  if (!editMode) dispatch(setEditMode(true));
  dispatch({
    type: actionTypes.TOGGLE_DO_NOT_DISTURB, data: newDoNotDisturb
  });
  if (newDoNotDisturb) {
    dispatch({
      type: actionTypes.TOGGLE_SERVICE_ROOM, data: false
    });
  }
}
export const toggleServiceRoomRequested = () => (dispatch, getState) => {
  const newServiceRoomRequested = !selectServiceRoomRequested(getState());
  const editMode = selectEditMode(getState());
  logger.debug(`toggleServiceRoomRequested: Pressed ${newServiceRoomRequested}`);
  if (!editMode) dispatch(setEditMode(true));
  dispatch({
    type: actionTypes.TOGGLE_SERVICE_ROOM, data: newServiceRoomRequested
  });
  if (newServiceRoomRequested) {
    dispatch({
      type: actionTypes.TOGGLE_DO_NOT_DISTURB, data: false
    });
  }
}
export const doNotDisturbLoading = (value) => (dispatch, getState) => {
  dispatch({
    type: actionTypes.TOGGLE_DO_NOT_DISTURB_LOADING, data: value
  });
}
export const serviceRoomLoading = (value) => (dispatch, getState) => {
  dispatch({
    type: actionTypes.TOGGLE_SERVICE_ROOM_LOADING, data: value
  });
}
export const updateCabinStatus = (isDoNotDisturb, isServiceRoomRequested) => (dispatch, getState) => {
  const payload = {
    isDoNotDisturb,
    isServiceRoomRequested,
  };
  dispatch({
    type: actionTypes.UPDATE_CABIN_STATUS, payload,
  });
}
// we should always use shipTime for most things
export const getShipTimeString = () => async (dispatch, getState) => {
  const shipTimeResponse = await XosService.getShipTime();
  const { 'ship-local-date-time': shipLocalDateTime } = shipTimeResponse;
  return shipLocalDateTime;
}
export const getUtcTimeString = () => (dispatch, getState) => {
  const time = new Date()
  return encodeURIComponent(time.toISOString().split('.')[0])
}
export const postDoNotDisturb = (value) => async (dispatch, getState) => {
  dispatch(doNotDisturbLoading(true));
  // we use UTC time because cabinDescription should be in UTC time (not GMT) and service now flag is default in GMT and does +1 day
  // todo: should we use journey start and journey end instead? this is a bigger change that would need more testing (we would need procedures to get journeyStart/journeyEnd)
  const shipTime = await dispatch(getShipTimeString());
  const dateFormat = 'YYYY-MM-DDTHH:mm:ss';
  //const yesterday = moment(shipTime).subtract(1, 'day').format(dateFormat);
  const tomorrow = moment(shipTime).add(1, 'day').format(dateFormat);
  const cabinVersion = selectCabinVersion(getState());
  const data = {
    "cabin-number": config.roomId,
    "cabin-version": cabinVersion,
    "do-not-disturb": {
      "end-date": tomorrow,
      "flag": value,
      "start-date": shipTime,
    },
    "property-code": config.propertyCode,
  };
  await XosService.postCabinDescription(data);
  dispatch(doNotDisturbLoading(false));
}
export const putDoNotDisturb = () => (dispatch, getState) => {
  return dispatch(postDoNotDisturb(true));
}
export const deleteDoNotDisturb = () => (dispatch, getState) => {
  return dispatch(postDoNotDisturb(false));
}
export const postServiceRoomRequested = (value) => async (dispatch, getState) => {
  dispatch(serviceRoomLoading(true));
  const shipTime = await dispatch(getShipTimeString());
  await XosService.serviceRoomRequest(value ? 'PUT' : 'DELETE', shipTime);
  dispatch(serviceRoomLoading(false));
}
export const putServiceRoomRequested = () => (dispatch, getState) => {
  return dispatch(postServiceRoomRequested(true));
}
export const deleteServiceRoomRequested = () => (dispatch, getState) => {
  return dispatch(postServiceRoomRequested(false));
}
// service side event toggle (throttled in index.js)
export const updateLocalDNDServiceRoom = (codeSource) => async (dispatch, getState) => {;
  logger.debug(`updateLocalDNDServiceRoom: fetching room status...`);
  //const isCommonRoom = getIsCommonRoom({ logger, config });
  //if (isCommonRoom) return logger.debug('dnd/servicenow disabled');
  const editMode = selectEditMode(getState());
  const now = new Date().toLocaleTimeString();
  logger.debug(`updateLocalDNDServiceRoom: fetching cabin description ${JSON.stringify({ editMode, codeSource, now })}`);
  if (editMode) return logger.debug('updateLocalDNDServiceRoom: preventing cabindescription fetch while in edit mode'); // prevent the initialize/data refresh call from updating state if saving a new service flag is in flight
  dispatch(serviceRoomLoading(true));
  dispatch(doNotDisturbLoading(true));
  // fetch remote state from cabindescription and update local state on mqtt event
  const cabinFetch = XosService.fetchCabinDescription();
  const shipTime = XosService.getShipTime();
  await Promise.all([cabinFetch, shipTime]).then(([response, shipTimeResp]) => {
    logger.debug(`updateLocalDNDServiceRoom: fetching room status complete`);
    const desc = {
      ...response,
      'ship-time': shipTimeResp
    };
    const editMode2 = selectEditMode(getState());
    if (editMode2) return logger.debug(`updateLocalDNDServiceRoom: preventing cabindescription update while in edit mode ${JSON.stringify({ editMode2, codeSource })}`);
    dispatch({
      type: actionTypes.XOS_DATA_LOADED,
      data: desc,
    })
    dispatch({
      type: actionTypes.STATEROOM_INFO,
      data: desc,
    })
    return desc;
  });
  dispatch(serviceRoomLoading(false));
  dispatch(doNotDisturbLoading(false));
}
// throttled in room-status-container.component.js after one of the two above events
export const updateRemoteDNDServiceRoom = () => (dispatch, getState) => {
  // send the POST / DELETE requests required to update remote state
  const doNotDisturb = selectDoNotDisturb(getState());
  const serviceRoomRequested = selectServiceRoomRequested(getState());
  const now = new Date().toLocaleTimeString();
  logger.debug(`updateRemoteDNDServiceRoom: updating remote DND service state ${JSON.stringify({ doNotDisturb, serviceRoomRequested, now }, null, 2)}`);
  const updateDoNotDisturb = doNotDisturb ? dispatch(putDoNotDisturb()) : dispatch(deleteDoNotDisturb());
  const updateServiceRoomRequested = serviceRoomRequested ? dispatch(putServiceRoomRequested()) : dispatch(deleteServiceRoomRequested());
  return Promise.all([updateDoNotDisturb, updateServiceRoomRequested])
    // assume that an mqtt event will eventually come to update the local state via onMqttCabinRestriction
    .finally(() => {
      dispatch(setEditMode(false));
      //dispatch(delayedDebouncedMqttEventHandler('updateRemoteDNDServiceRoom'));
    });
}