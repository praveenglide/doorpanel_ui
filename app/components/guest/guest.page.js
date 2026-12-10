import React, { Component } from 'react'
import PropTypes from 'prop-types'
import { withRouter } from 'react-router'
import { connect } from 'react-redux'
import i18n from 'exm-i18n'
import logger from '../../lib/logger'

import config from 'exm-config'

import { getDataFromDetectedMedallions } from '../../lib/credentialsHelper'
import { populateEmptyCredentials } from '../../actions/medallion.actions'

import Background from '../background/background.component'
import AuthenticatedGuest from '../authenticated-guest/authenticated-guest'
import { Welcome, PrincessLogo } from '../lockscreen-instructions/lockscreen-instructions'
import { GlowContainer } from '../circle-photo/circle-photo.component'

import ppLogo from '../../img/3-pp-lose.svg'

import {
  MAX_USER_COUNT,
  SWEEPS_ENROLL_PAGES,
  SWEEPS_PLAY_STATES
} from '../../lib/constants'

import {
  sweepsVisible,
  isSweepsSpecial,
  showEnrollmentButton,
  sweepsPaused,
  sweepsDisabled,
  casinoClosed,
  isUnderageGuest,
  isSweepsLose,
  sweepsSessionDone,
  getPlayQueueTop,
} from '../../lib/sweepsHelper'
import CSS from './guest.style.sass'
import {
  showSweepsEnrollModal,
  changeSweepsFtue,
  showSweepsInfoModal,
  updateSweepsPlayState,
  playSweepstakes
} from '../../actions/sweeps.actions'
import SweepsStatusButton from '../sweeps-status-button/sweeps-status-button.js'

class GuestList extends Component {
  componentDidUpdate(prevProps) {
    if (prevProps.medallions !== this.props.medallions) {
      this.props.dispatch(populateEmptyCredentials(this.props.medallions))
    }
  }
  render() {
    const { guests, onImageLoad, medallions, filterArray } = this.props
    if (!guests.length) return <PrincessLogo />
    //console.log('GuestList', guests)
    logger.debug(`Guests: ${JSON.stringify(guests)}, ${JSON.stringify(medallions)}, ${JSON.stringify(filterArray)}`)
    return (
      <div className={`${CSS.imagesContainer} ${guests.length === 1 && CSS.centered}`}>
        {guests.map((guest, i) => {
          return (i < MAX_USER_COUNT) ? (
            <AuthenticatedGuest
              key={`auth-guest-${i}`}
              numberOfGuests={guests.length}
              onImageLoad={onImageLoad}
              guest={guest} />
          ) : null
        })}
      </div>
    )
  }
}

export const Guests = connect(({ credentials, session }, { filterArray }) => {
  const medallions = session.medallions
  const guests = getDataFromDetectedMedallions(credentials, medallions, filterArray) || []
  //console.log('Guests', guests, credentials, medallions, filterArray)
  return {
    guests,
    medallions,
  }
}, (dispatch) => ({ dispatch }))(GuestList)

class GuestPage extends Component {
  state = {
    guestImageLoaded: false
  }
  hideGuestMomentarily = () => {
    this.hideGuestTimeout = setTimeout(() => {
      if (config.enableSweeps) {
        logger.debug('GuestPage: hiding guest image')
        this.setState({ guestImageLoaded: true })
      } else {
        logger.debug('GuestPage: not hiding guest image as sweeps is disabled')
      }
    }, 5000) // show guest image for 1 second before showing the PP logo
  }
  componentDidMount() {
    // play sweeps with whoever is currently on the authed list
    this.playSweeps(this.props)

    if (this.props.guests && this.props.guests.length && this.props.guests[0] && this.props.guests[0].information && this.props.guests[0].information) {
      this.hideGuestMomentarily()
    }
  }
  componentDidUpdate(prevProps) {
    if (this.props.sweepstakes.playQueue.length !== prevProps.sweepstakes.playQueue.length) {
      this.playSweeps(this.props)
    }
  }
  componentWillUnmount() {
    clearTimeout(this.hideGuestTimeout);
  }
  playSweeps = (props) => {
    if (!config.enableSweeps) return;
    if (this.props.sweepstakes.enabled && !props.sweepstakes.showEnrollModal) {
      const sweepsDone = sweepsSessionDone(props.sweepstakes.playQueue)
      if (!sweepsDone) {
        const player = getPlayQueueTop(props.sweepstakes.playQueue)
        // play sweeps if the state is READY, meaning they haven't played yet during this auth session
        if (player && player.state === SWEEPS_PLAY_STATES.READY) {
          logger.info(`sweeps: going to play sweeps, playQueue: ${JSON.stringify(props.sweepstakes.playQueue, null, 4)}`)
          // only play sweeps oncer per guest per auth session
          this.props.dispatch(updateSweepsPlayState(SWEEPS_PLAY_STATES.REQUEST_IN_FLIGHT))
          this.props.dispatch(playSweepstakes(config.roomId, player.medallionId))
        } else {
          logger.debug(`sweeps: not playing sweeps because another request is in progress`)
        }
      } else {
        logger.debug(`sweeps: not playing sweeps because we are done for this auth session`)
      }
    }
    if (!this.props.sweepstakes.enabled) {
      logger.debug('sweeps: not going to play sweepstakes because it is currently disabled')
    }
  }
  render() {
    return (
      <Background authStage="unlocked">
        <div className={CSS.body}>
          <Welcome>
            <div className={CSS.welcome}>
              {i18n.t('door_unlocked')}
            </div>
          </Welcome>
          {this.renderGuests()}
          <div className={CSS.instructions}>
            {this.renderSweepsBtn()}
          </div>
        </div>
      </Background>
    )
  }
  renderGuests() {
    const {
      sweepstakes: sweepsState,
      sweepsVisibleValue,
      sweepsSpecialValue, 
      sweepsLoseValue,
    } = this.props
    const { enabled, playResult } = sweepsState
    if (enabled && playResult && sweepsVisibleValue && !sweepsSpecialValue && sweepsLoseValue && this.state.guestImageLoaded) {
      return (
        <div className={CSS.ppLogoContainer}>
          <GlowContainer>
            <img className={CSS.ppLogo} src={ppLogo} />
          </GlowContainer>
        </div>
      )
    }
    return (
      <Guests onImageLoad={this.hideGuestMomentarily} />
    )
  }
  showSweepsInfo = () => {
    this.props.dispatch(showSweepsInfoModal(true))
  }
  renderSweepsBtn() {
    if (!this.state.guestImageLoaded) return null
    if (!config.enableSweeps) return null
    const {
      sweepstakes: sweepsState,
      sweepsVisibleValue,
      sweepsSpecialValue, 
      showEnrollmentValue,
      sweepsPausedValue,
      sweepsDisabledValue,
      casinoClosedValue,
      isUnderageValue,
      sweepsLoseValue,
    } = this.props
    const { enabled, playResult, playMessage } = sweepsState
    const { IsHidden } = (playResult || {})
    //console.log(showEnrollmentValue)
    if (enabled) {
      if (!playResult) {
        // if the play result has not come back yet, show the button with the activity indicator
        //logger.debug('sweeps: guest.page.renderSweepsBtn() showing busy button')
        return <SweepsStatusButton gameState="BUSY" />
      }
      if (!sweepsVisibleValue) {
        return null
      }
      if (sweepsSpecialValue) {
        //logger.debug('sweeps: guest.page.renderSweepsBtn() is special')
        if (showEnrollmentValue) {
          //logger.debug('sweeps: guest.page.renderSweepsBtn() no longer showing enrollment button on door panels')
          if (!config.showSweepsEnroll) return null
          return (
            <SweepsStatusButton
              gameState="UNENROLLED"
              text={i18n.t('sweeps_press_to_play')}
              onClick={this.enrollInSweeps}
            />
          )
        }
        if (sweepsPausedValue || sweepsDisabledValue) {
          //logger.info('sweeps: guest.page.renderSweepsBtn() showing disabled button')
          if (!config.showSweepsMessaging) return null
          return (
            <SweepsStatusButton
              gameState="DISABLED"
              text={i18n.t('sweeps_game_closed_for_now')}
              onClick={this.showSweepsInfo}
            />
          )
        }
        if (casinoClosedValue) {
          //logger.info('sweeps: guest.page.renderSweepsBtn() showing casino closed button')
          if (!config.showSweepsMessaging) return null
          return (
            <SweepsStatusButton
              gameState="CASINO_CLOSED"
              text={i18n.t('sweeps_game_closed_for_now')}
              onClick={this.showSweepsInfo}
            />
          )
        }
        if (isUnderageValue) {
          if (!config.showSweepsMessaging) return null
          //logger.info('sweeps: guest.page.renderSweepsBtn() showing ungerage guest button')
          return (
            <SweepsStatusButton
              gameState="UNDERAGE_GUEST"
              text={i18n.t('sweeps_only_adults_can_play')}
              onClick={this.showSweepsInfo}
            />
          )
        }
        //logger.warn('sweeps: not showing sweeps result button in this case')
      } else {
        if (sweepsLoseValue) {
          //logger.info('sweeps: guest.page.renderSweepsBtn() showing sweeps lose button')
          return (
            <SweepsStatusButton
              gameState="LOSE"
              text={i18n.t(playMessage)}
              onClick={this.showSweepsInfo}
            />
          )
        }
        //logger.debug('sweeps: guest.page.renderSweepsBtn() they won so not showing any button')
        // they won, no need to show button because the sweeps win modal will take over entire screen
      }
    } else {
      if (IsHidden) {
        //logger.warn('sweeps: guest.page.renderSweepsBtn(): sweeps is currently invisible!')
      }
    }
  }
  enrollInSweeps = () => {
    logger.info('sweeps: guest.page.enrollInSweeps()')
    this.props.dispatch(changeSweepsFtue(SWEEPS_ENROLL_PAGES.ENROLLMENT))
    this.props.dispatch(showSweepsEnrollModal(true))
  }
}

GuestPage.defaultProps = {
  medallions: {},
  manifest: {},
  credentials: [],
  stateroom: {},
}

GuestPage.propTypes = {
  medallions: PropTypes.object.isRequired,
  manifest: PropTypes.object.isRequired,
  credentials: PropTypes.array.isRequired,
  stateroom: PropTypes.object.isRequired,
}

function mapStateToProps({ credentials, session, stateroom, manifest, sweepstakes }, { filterArray }) {
  const { medallions } = session
  const guests = getDataFromDetectedMedallions(credentials, medallions, filterArray) || []
  return {
    medallions,
    manifest,
    credentials,
    stateroom,
    sweepstakes,
    sweepsVisibleValue: sweepsVisible(sweepstakes),
    sweepsSpecialValue: isSweepsSpecial(sweepstakes),
    showEnrollmentValue: showEnrollmentButton(sweepstakes),
    sweepsPausedValue: sweepsPaused(sweepstakes),
    sweepsDisabledValue: sweepsDisabled(sweepstakes),
    casinoClosedValue: casinoClosed(sweepstakes),
    isUnderageValue: isUnderageGuest(sweepstakes),
    sweepsLoseValue: isSweepsLose(sweepstakes),
    guests,
  }
}

export default withRouter(connect(mapStateToProps, (dispatch) => ({ dispatch }))(GuestPage))
