import React from 'react'
import { connect } from 'react-redux'
import config from 'exm-config'

import { MAX_USER_COUNT } from '../../lib/constants'
import CSS from './cabin-occupants.sass'

const CabinOccupants = ({
  guests = [],
  allGuestsHidName,
  singleGuest,
  maxUserCount
}) => {
  if (allGuestsHidName) {
    return (
      <div className={ CSS.logo }>
        <div className={ CSS.seaWitch } />
      </div>
    )
  }
  return (
    <div className={ `${CSS.cabinOccupantsContainer} ${singleGuest ? CSS.singleGuest : ''}` }>
      {guests.map((guest, i) => {
        const {
          privacyMode = false,
          guestInStateroom = false,
          levelClass = '',
          noName = false,
          displayName = '',
        } = (guest || {});
        if (privacyMode || noName || (i >= maxUserCount)) {
          return null;
        }
        return (
          <div key={ `guest-${ i }` } className={CSS.cabinOccupantContainer}>
            <div className={`${CSS.cabinOccupantInfo} ${(guestInStateroom || config.disableOccupancyDisplay) ? CSS.guestInStateroom : CSS.guestOutsideStateroom}`}>
              <div className={`${CSS.cabinOccupantsLevels} ${ CSS[levelClass] }`} />
              <div className={`${CSS.cabinOccupantsNames}`}>
                {displayName}
              </div>
            </div>
          </div>
        );
      })}
    </div>
  )
}

const mapStateToProps = (state) => {
  const stateroomGuests = state.stateroom.guests;
  //const guests = [...state.stateroom.guests, ...state.stateroom.guests, ...state.stateroom.guests];
  const occupancy = state.cabin.occupancy;

  const guests = (stateroomGuests || []).map((guest) => {
    // 'celebrations', 'check-in-reason', 'check-in-status', 'do-not-disturb',
    // 'door-panel-privacy', 'first-name', 'isolation-flag', 'last-name',
    // 'service-now-flag', 'uiid'
    const {
      'first-name': firstName = '',
      'last-name': lastName = '',
      'loyalty-level': level = '',
      'door-panel-privacy': privacyMode = false,
      uiid,
    } = (guest || {});
    const noName = !firstName && !lastName;
    const lastInitial = lastName ? `${lastName.slice(0, 1)}.` : '';
    const lastNameOrInitial = config.showLastName ? lastName : lastInitial;
    const displayName = `${firstName} ${lastNameOrInitial}`;
    const levelClass = level && level.includes('Club Princess') ? 'clubPrincess' : `${(level || 'blue').toLowerCase()}`;
    // 'UserId', 'inStateroom'
    const guestOccupancy = (occupancy || []).find(({ UserId }) => UserId == uiid);
    const guestInStateroom = guestOccupancy?.inStateroom;
    return {
      privacyMode,
      noName,
      displayName,
      levelClass,
      guestInStateroom,
    }
  });
  const allGuestsHidName = config.showGuestNamesOnLockScreen === 0 || guests.every((guest) => guest.privacyMode);
  const singleGuest = guests.length === 1;
  const maxUserCount = config.maxUserCount !== void 0 ? config.maxUserCount : MAX_USER_COUNT;

  return {
    guests,
    allGuestsHidName,
    singleGuest,
    maxUserCount,
  }
}

export default connect(mapStateToProps, (dispatch) => ({ dispatch }))(CabinOccupants)