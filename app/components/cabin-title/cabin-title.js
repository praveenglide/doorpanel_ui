import React, { Component } from 'react'
import { connect } from 'react-redux'
import i18n from 'exm-i18n'
import config from 'exm-config'

import { selectIsAdaCabin } from '../../actions/cabin.actions'

import CSS from './cabin-title.sass'

class CabinTitle extends Component {
  render() {
    const {
      stateroom: {
        isDoNotDisturb,
        isServiceRoomRequested,
        title,
      },
      isAdaCabin,
      isAnyGuestInStateroom,
    } = this.props;
    // @ccongdon - we always want the DND/ServiceRoom buttons to show, and act as lights. Note: does this get reset every refresh? (15 min)
    const { roomId, roomName, roomIdToRoomName } = config;
    const roomIdToRoomNameMap = (roomIdToRoomName || '')
      .replace(/\r\n/g, '\n')
      .replace(/\r/g, '\n')
      .replace(/\\n/g, '\n')
      .split('\n')
      .reduce((collector, suiteTxtLine) => {
        const [mappedRoomIdRaw, mappedRoomNameRaw] = (suiteTxtLine || '').split('|');
        const mappedRoomId = (mappedRoomIdRaw || '').trim();
        if (!mappedRoomId) {
          return collector;
        }
        const mappedRoomName = (mappedRoomNameRaw || '').trim().split('<br />').map((roomNameLine) => (
          <div className={CSS.roomNameLine}>{roomNameLine}</div>
        ));
        return {
          ...collector,
          [mappedRoomId]: mappedRoomName,
        };
      }, {});
    const suiteRoomName = roomIdToRoomNameMap[roomId];
    const suiteName = suiteRoomName || roomName; // either comes from A) XICMS or B) run-ui.sh and /var/opt/panel-ui/suites.txt
    const displayRoomName = suiteName || roomId || title || i18n.t('not_available');
    return (
      <div className={CSS.cabinTitleContainer}>
        <div className={`${CSS.cabinTitleBackground} ${isAdaCabin ? CSS.adaTouchpointAbove : ''}`} />
        <div className={CSS.roomAndIcon}>
          {
            isDoNotDisturb ? <div className={CSS.doNotDisturbIcon} /> :
            isServiceRoomRequested ? <div className={CSS.serviceNowIcon} /> :
            null
          }
          <div className={`${CSS.roomName} ${isAnyGuestInStateroom ? CSS.activeRoomName : ''}`}>
            {displayRoomName}
          </div>
        </div>
      </div>
    )
  }
}

function mapStateToProps(state) {
  const isAdaCabin = selectIsAdaCabin(state);
  const isAnyGuestInStateroom = (state.cabin.occupancy || []).some(({ inStateroom }) => inStateroom);
  return {
    stateroom: state.stateroom,
    isAdaCabin,
    isAnyGuestInStateroom,
  };
}

function mapDispatchToProps(dispatch) {
  return {
    dispatch,
  }
}

export default connect(mapStateToProps, mapDispatchToProps)(CabinTitle)
