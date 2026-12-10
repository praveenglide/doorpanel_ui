import * as actionTypes from '../actions/actionTypes'
import initialState from './initialState'
import logger from '../lib/logger'
import moment from 'moment'

export default function stateroom(state = initialState.stateroom, action) {
  switch (action.type) {
    case actionTypes.STATEROOM_INFO: 
      return {
        ...state,
        ...parseStateroomInfo(action.data, state)
      }
    case actionTypes.TOGGLE_SERVICE_ROOM:
      return {
        ...state,
        isServiceRoomRequested: action.data,
      }
    case actionTypes.TOGGLE_SERVICE_ROOM_ERROR:
      return {
        ...state,
        isServiceRoomError: action.data,
      }
    case actionTypes.TOGGLE_SERVICE_ROOM_LOADING:
      return {
        ...state,
        isServiceRoomLoading: action.data,
      }
    case actionTypes.TOGGLE_DO_NOT_DISTURB:
      return {
        ...state,
        isDoNotDisturb: action.data,
      }
    case actionTypes.TOGGLE_DO_NOT_DISTURB_ERROR:
      return {
        ...state,
        isDoNotDisturbError: action.data,
      }
    case actionTypes.TOGGLE_DO_NOT_DISTURB_LOADING:
      return {
        ...state,
        isDoNotDisturbLoading: action.data,
      }
    case actionTypes.SET_EDIT_MODE:
      return {
        ...state,
        editMode: action.data,
      }
    case actionTypes.UPDATE_CABIN_STATUS: {
      const { isDoNotDisturb, isServiceRoomRequested } = (action.payload || {});
      return {
        ...state,
        isDoNotDisturb,
        isServiceRoomRequested,
      }
    }
    case actionTypes.REMOVE_USER_FROM_CABIN: {
      const uiid = action.data
      const previousUsers = [...state.guests]
      const guestToRemove = previousUsers.find(user => user.uiid === uiid)

      if (guestToRemove) {
        return {
          ...state,
          guests: previousUsers.filter(g => g.uiid !== guestToRemove.uiid)
        }
      }
      logger.warn(`User ${uiid} was not found when trying to remove it from the stateroom`)
      return state
    }
    case actionTypes.PERSONAL_DETAILS_BY_UIID: {
      return {
        ...state,
        personalDetailsByUiid: action.payload,
      }
    }
    case actionTypes.ENTITLEMENT_BG_VIDEOS_BY_OCEANID: {
      const { entitlementBgVideosByOceanId = {}, ssvByUiid = {} } = (action.payload || {});
      return {
        ...state,
        entitlementBgVideosByOceanId,
        ssvByUiid,
      }
    }
    default:
      return state
  }
}

function parseStateroomInfo(data, initialState = {}) {
  if (!data['cabin-attributes-lst'] || !data['cabin-attributes-lst'].length) {
    return initialState
  }
  const { guests, category } = (data['cabin-attributes-lst'][0] || {});
  const roomHasGuests = guests && guests.length;
  const roomHadGuests = initialState.guests && initialState.guests.length;
  // I think this is true for one parseStateroomInfo iteration, used to basically make sure the
  // dnd/servicenow flags are toggled to false when the room goes full to empty
  // we can probably use this for other triggers as well
  const roomNowEmpty = roomHadGuests && !roomHasGuests;
  // cody - added some changes so that DND / Service Room buttons act as lights as per @ccongdon
  const isDoNotDisturb = roomHasGuests ? (guests || []).some(guest => guest['do-not-disturb']) : roomNowEmpty ? false : initialState.isDoNotDisturb;
  const title = data['cabin-attributes-lst'][0]['cabin-number']
  const shipTime = data['ship-time']
  // cody - added some changes so that DND / Service Room buttons act as lights as per @ccongdon
  const isServiceRoomRequested = roomHasGuests ? (guests || []).some(guest => guest['service-now-flag']) : roomNowEmpty ? false : initialState.isServiceRoomRequested;
  // cody - not sure if we need light-capability for isolation flag so leaving it alone
  const isIsolationFlag = (guests || []).some(guest => guest['isolation-flag'])
  const todaysCelebrations = (guests || []).reduce((celebrations, guest) => {
    const currCelebrations = guest.celebrations && guest.celebrations['own-celebrations']
    if (currCelebrations && currCelebrations.length) {
      for (let i = 0; i < currCelebrations.length; i++) {
        if (moment(currCelebrations[i]['date-time']).isSame(getShipLocalDateTime(shipTime), 'day')) {
          celebrations.push(currCelebrations[i])
        }
      }
    }
    return celebrations
  }, []);
  //console.log('CODY', isDoNotDisturb, isServiceRoomRequested);
  return {
    title,
    guests,
    isDoNotDisturb,
    isServiceRoomRequested,
    isIsolationFlag,
    todaysCelebrations,
    category,
    roomNowEmpty,
  }
}

function getShipLocalDateTime(shipTime) {
  logger.debug(`ship-time from event: ${JSON.stringify(shipTime)}`)
  return (!shipTime || !shipTime['ship-local-date-time']) ? moment() : moment(shipTime['ship-local-date-time'])
}

