import React, { Component } from 'react'
import { connect } from 'react-redux'
import config from 'exm-config'
import { debounce } from 'lodash'
import i18n from 'exm-i18n'

import {
  toggleDoNotDisturb,
  toggleServiceRoomRequested,
  updateRemoteDNDServiceRoom,
  selectIsAdaCabin,
  getIsCommonRoom,
  selectIsAdaCabinButton,
} from '../../actions/cabin.actions'

import dndImg from '../../img/3-dnd.svg'
import serviceImg from '../../img/3-servicenow.svg'
import dndOnImg from '../../img/3-dnd-on.svg'
import serviceOnImg from '../../img/3-servicenow-on.svg'
import chevronImg from '../../img/3-chevron.svg'
import lockedImg from '../../img/3-locked.svg'
import unlockedImg from '../../img/3-unlocked.svg'
import dotsImg from '../../img/3-dots.svg'

import { newlineToBr } from '../../lib/sweepsHelper'
import logger from '../../lib/logger'

import CSS from './room-status-container.style.sass'

class RoomStatusContainer extends Component {
  toggleDoNotDisturb = () => {
    this.props.dispatch(toggleDoNotDisturb());
    return this.props.debouncedUpdateRemoteDNDServiceRoomState();
  }
  toggleServiceRoomRequested = () => {
    this.props.dispatch(toggleServiceRoomRequested());
    return this.props.debouncedUpdateRemoteDNDServiceRoomState();
  }
  render() {
    const isCommonRoom = getIsCommonRoom({ logger, config });
    const {
      isDoNotDisturb,
      isServiceRoomRequested,
      isDoNotDisturbLoading,
      isServiceRoomRequestedLoading,
      authStage,
      isAdaCabin,
      isAdaCabinButton,
    } = this.props;
    const bottomCenterImg = {
      'locked': lockedImg,
      'unlocked': unlockedImg,
      'dots': dotsImg,
      'normal': chevronImg
    }[authStage] || chevronImg;
    //console.log(isAdaCabin)
    const normalMessage = isAdaCabin ? i18n.t('touch_medallion_above') : i18n.t('touch_medallion_below');
    const deniedMessage = isAdaCabin ? i18n.t('for_entry_touch_medallion_above') : i18n.t('for_entry_touch_medallion_below');
    const lockedMessage = isAdaCabin ? i18n.t('for_reentry_touch_medallion_above') : i18n.t('for_reentry_touch_medallion_below');
    const unlockedMessage = isAdaCabinButton ? i18n.t('push_button_for_entry') : i18n.t('turn_door_handle_for_entry');
    const message = {
      'normal': normalMessage,
      'dots': i18n.t('access_being_verified'),
      'locked': lockedMessage,
      'denied': deniedMessage,
      'unlocked': unlockedMessage,
    }[authStage] || normalMessage;
    //console.log(config.hideDndControls, config.hideHousekeepingControls)
    //logger.debug(`roomStatusContainer: ${config.hideDndControls}, ${config.hideHousekeepingControls}`);
    const isLoading = (isDoNotDisturbLoading || isServiceRoomRequestedLoading);
    const isDoNotDisturbVisible = (!isCommonRoom && !config.hideDndControls);
    const isServiceRoomRequestedVisible = (!isCommonRoom && !config.hideHousekeepingControls);
    return (
      <div className={`${CSS.overlay} ${isAdaCabin ? CSS.adaTouchpointAbove : ''}`}>
        {(isLoading) ? (
          <div className={`${CSS.loadingDots}`}>{'...'}</div>
        ) : null}
        <div className={CSS.bottom}>
          <div
            className={`${CSS.area} ${CSS.bottomLeft}`}
            onClick={isDoNotDisturbVisible ? this.toggleDoNotDisturb : () => {}}
            style={{ visibility: isDoNotDisturbVisible ? 'visible' : 'hidden'}}
            role="button"
            aria-pressed={isDoNotDisturb}
          >
            <div className={`${CSS.iconWrapper} ${isDoNotDisturb && CSS.isDoNotDisturb}`}>
              <div className={CSS.iconWrapperInner}>
                <img
                  className={CSS.iconImage}
                  src={isDoNotDisturb ? dndOnImg : dndImg}
                />
              </div>
            </div>
            <div className={`${CSS.btnText} ${isDoNotDisturb ? CSS.btnTextActive : ''}`}>
              {newlineToBr(i18n.t('privacy_please'))}
            </div>
          </div>
          <div className={`${CSS.message} ${isAdaCabin ? CSS.adaTouchpointAbove : ''}`}>
            {newlineToBr(message)}
          </div>
          <div
            className={CSS.bottomCenter}
            style={{ width: authStage === 'dots' ? '3.75rem' : '3rem'}}
          >
            <img
              className={`
                ${CSS.bottomCenterImg}
                ${isAdaCabin && chevronImg === bottomCenterImg ? CSS.bottomCenterImgFlipped : ''}
              `}
              src={bottomCenterImg}
            />
          </div>
          <div
            className={`${CSS.area} ${CSS.bottomRight}`}
            onClick={isServiceRoomRequestedVisible ? this.toggleServiceRoomRequested : () => {}}
            style={{ visibility: isServiceRoomRequestedVisible ? 'visible' : 'hidden'}}
            role="button"
            aria-pressed={isServiceRoomRequested}
          >
            <div className={`${CSS.iconWrapper} ${isServiceRoomRequested && CSS.isServiceRoomRequested}`}>
              <div className={CSS.iconWrapperInner}>
                <img
                  className={CSS.iconImage}
                  src={isServiceRoomRequested ? serviceOnImg : serviceImg}
                />
              </div>
            </div>
            <div className={`${CSS.btnText} ${isServiceRoomRequested ? CSS.btnTextActive : ''}`}>
              {newlineToBr(i18n.t('service_stateroom'))}
            </div>
          </div>
        </div>
      </div>
    )
  }
}

function mapStateToProps(state) {
  const isAdaCabin = selectIsAdaCabin(state);
  const isAdaCabinButton = selectIsAdaCabinButton(state);
  const {
    isDoNotDisturb,
    isServiceRoomRequested,
    isDoNotDisturbLoading,
    isServiceRoomRequestedLoading,
  } = (state.stateroom || {})
  return {
    isDoNotDisturb,
    isServiceRoomRequested,
    isDoNotDisturbLoading,
    isServiceRoomRequestedLoading,
    isAdaCabin,
    isAdaCabinButton,
  }
}


function mapDispatchToProps(dispatch) {
  // wait until buttons stop getting pressed for 3 seconds to send remote update
  const debouncedUpdateRemoteDNDServiceRoomState = debounce(() => dispatch(updateRemoteDNDServiceRoom()), 3000, { leading: false, trailing: true });
  return {
    //updateDoNotDisturbAndService: bindActionCreators(updateDoNotDisturbAndService, dispatch),
    debouncedUpdateRemoteDNDServiceRoomState, 
    dispatch,
  }
}

export default connect(mapStateToProps, mapDispatchToProps)(RoomStatusContainer)
