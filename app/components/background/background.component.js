import React, { Component } from 'react'
import { CSSTransitionGroup } from 'react-transition-group'
import { connect } from 'react-redux'
import { withRouter } from 'react-router'
import config from 'exm-config'

import { paths } from '../../routes'

import CabinTitle from '../cabin-title/cabin-title'
import RoomStatusContainer from '../room-status-container/room-status-container.component'
import CabinOccupants from '../cabin-occupants/cabin-occupants'

import { selectIsAdaCabin } from '../../actions/cabin.actions'

import CSS from './background.style.sass'

import sweepsLogo from '../../img/3-pp-logo.svg'
import sweepsIcon from '../../img/3-pp-icon.svg'

export const TRANSITION_TIMEOUT = 700

export const BaseBackgroundGradient = ({ children, backgroundImage, isSweepsModal, isAdaCabin }) => {
  const style = backgroundImage ? { backgroundImage: `url('${backgroundImage}')` } : {}
  return (
    <div className={`${CSS.backgroundContainer} ${isAdaCabin && !isSweepsModal ? CSS.adaTouchpointAbove : ''}`}>
      <div className={CSS.backgroundGradient} />
      <div className={CSS.backgroundGradientChildren} style={style}>
        { children }
      </div>
    </div>
  )
}
export const BackgroundGradient = connect((state) => {
  const isAdaCabin = selectIsAdaCabin(state);
  return {
    isAdaCabin,
  }
})(BaseBackgroundGradient)

const StatusLight = ({ authStage, isAdaCabin }) => {
  return (
    <div className={`
      ${CSS.status}
      ${isAdaCabin ? CSS.adaTouchpointAbove : ''}
      ${(
        (authStage === 'dots' && CSS.authenticationStarted) ||
        (authStage === 'unlocked' && CSS.unlocked) ||
        (authStage === 'denied' && CSS.locked) ||
        (authStage === 'locked' && CSS.locked)
      )}
    `} />
  )
}
const StatusLightWithRouter = connect((state) => {
  const isAdaCabin = selectIsAdaCabin(state);
  return {
    isAdaCabin,
  }
})(withRouter(StatusLight))

class Background extends Component {
  /*
  cabinIsOccupied() {
    return (this.props.occupancy || []).some((guest) => {
      return guest.inStateroom === true || guest.inStateroom === 'true'
    })
  }
  */
  render() {
    const {
      hideCabinTitle,
      hideStatusContainer,
      hideCabinOccupants,
      useFade,
      children,
      authStage,
      showPrizesLogo,
      isSweepsModal,
      showSweepsIcon,
      background_image,
      isAdaCabin,
    } = this.props
    const sections = (
      <div className={CSS.sectionsContainer}>
        <div className={`${CSS.section1} ${isSweepsModal ? CSS.isSweepsModal : ''}`}>
          <div className={CSS.section1Centering}>
            {hideCabinOccupants ? null : <CabinOccupants />}
            {showPrizesLogo ? (
              <div className={CSS.prizesLogo}>
                <img
                  className={CSS.prizesLogoImg}
                  src={sweepsLogo}
                />
              </div>
            ) : null }
          </div>
        </div>
        <div className={CSS.section2}>
          <div className={CSS.section2Centering}>
            {children}
          </div>
        </div>
        <div className={CSS.section3}>{hideStatusContainer ? null : (
          <RoomStatusContainer authStage={authStage} />
        )}</div>
      </div>
    );
    const fadeAppliedSections = useFade ? (
      <CSSTransitionGroup
        className={CSS.transitionGroup}
        transitionName="fade-in-out"
        transitionEnterTimeout={TRANSITION_TIMEOUT}
        transitionLeaveTimeout={TRANSITION_TIMEOUT}>
          {sections}
      </CSSTransitionGroup>
    ) : sections;
    //console.log('background authStage', authStage)
    return (
      <BackgroundGradient backgroundImage={background_image} isSweepsModal={isSweepsModal}>
        <div className={`${CSS.cabinTitleContainer} ${isAdaCabin ? CSS.adaTouchpointAbove : ''}`}>
          {hideCabinTitle ? null : <CabinTitle />}
          {showSweepsIcon ? (
            <img className={`${CSS.sweepsIcon} ${isAdaCabin ? CSS.adaTouchpointAbove : ''}`} src={sweepsIcon} />
          ) : null}
        </div>
        <div className={`${CSS.backgroundChildren} ${isAdaCabin && !isSweepsModal ? CSS.adaTouchpointAbove : ''}`}>
          { fadeAppliedSections }
        </div>
        <StatusLightWithRouter authStage={authStage} />
      </BackgroundGradient>
    )
  }
}

export default withRouter(
  connect(
    (state, { history, authStage: authStageProp }) => {
      const route = history.location.pathname;
      //console.log('background route ', route, paths.loading, authStageProp);
      const authStage = authStageProp ? authStageProp : (
        route === paths.loading && 'dots' ||
        'normal'
      )

      const showSweepsIcon = state.sweepstakes.isOptedIn

      const background_image = state.manifest.imageUrls.background_image;

      const isAdaCabin = selectIsAdaCabin(state);

      return {
        authStage,
        showSweepsIcon,
        background_image,
        isAdaCabin,
      }
    }
  )(Background)
)