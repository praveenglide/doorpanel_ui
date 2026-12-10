import React, { Component } from 'react'
import { withRouter } from 'react-router'
import { connect } from 'react-redux'
import { bindActionCreators } from 'redux'
import { showSweepsInfoModal } from '../../actions/sweeps.actions'
import SweepsInfo from '../sweeps-info/sweeps-info'
import SweepsEnroll from '../sweeps-enroll/sweeps-enroll'
import SweepsWin from '../sweeps-win/sweeps-win'
import * as sweepsHelper from '../../lib/sweepsHelper'
import constants from '../../lib/constants'
import logger from '../../lib/logger'
import i18n from 'exm-i18n'
import config from 'exm-config'

/*
 * Controls which, if any, of the sweeps full screen modals to display to the user based on the redux state.
 */
class SweepsOverlay extends Component {
  render() {
    if (!config.enableSweeps) return null
    let content = null

    // determine which sweeps modal (if any) should currently be showing on the screen
    if (this.showEnroll()) {
      logger.debug('sweeps: SweepsOverlay.render(): showing sweeps enrollment dialog')
      content = <SweepsEnroll/>
    }
    else if (this.showWin()) {
      // show the "you won" message
      logger.debug('sweeps: SweepsOverlay.render(): showing sweeps win dialog')
      content = <SweepsWin/>
    }
    else if (this.showCasinoClosed()) {
      // show the casino is closed message
      logger.debug('sweeps: SweepsOverlay.render(): showing sweeps casino closed dialog')

      content = (
        <SweepsInfo
          title={i18n.t('sweeps_not_available')}
          text1={i18n.t('sweeps_not_available_message1')}
          text2={i18n.t('sweeps_not_available_message2')}
          onConfirmClick={() => this.props.showInfoModal(false)}
          autoCloseTime={constants.SWEEPS_MODAL_CLOSE_DELAY}
        />
      )
    }
    else if (this.showSweepsPaused() || this.showSweepsDisabled()) {
      // show the sweepstakes is disabled message
      logger.debug('sweeps: SweepsOverlay.render(): showing sweeps disabled dialog')

      content = (
        <SweepsInfo
          title={i18n.t('sweeps_not_available')}
          text1={i18n.t('sweeps_not_available_message1')}
          text2={i18n.t('sweeps_not_available_message2')}
          onConfirmClick={() => this.props.showInfoModal(false)}
          autoCloseTime={constants.SWEEPS_MODAL_CLOSE_DELAY}
        />
      )
    }
    else if (this.showLose() && !config.showSweepsMessaging) {
      // show the "you didn't win" message
      logger.debug('sweeps: SweepsOverlay.render(): showing sweeps lose dialog')

      content = (
        <SweepsInfo
          title={
            //i18n.t(this.props.sweepstakes.playMessage) || // disable?
            i18n.t('sweeps_you_didnt_win')
          }
          text1={i18n.t('sweeps_better_luck_message1')}
          text2={i18n.t('sweeps_better_luck_message2')}
          onConfirmClick={() => this.props.showInfoModal(false)}
          autoCloseTime={constants.SWEEPS_MODAL_CLOSE_DELAY}
        />
      )
    }

    return content
  }

  showEnroll() {
    return this.props.sweepstakes.showEnrollModal
  }

  showWin() {
    return (
      sweepsHelper.isSweepsWin(this.props.sweepstakes) &&
      this.props.sweepstakes.showWinModal &&
      sweepsHelper.sweepsVisible(this.props.sweepstakes)
    )
  }

  showLose() {
    return (
      this.props.sweepstakes.showInfoModal &&
      sweepsHelper.isSweepsLose(this.props.sweepstakes)
    )
  }

  showCasinoClosed() {
    return (
      this.props.sweepstakes.showInfoModal &&
      sweepsHelper.isSweepsSpecialCode(this.props.sweepstakes, constants.SWEEPS_ERRORS.CASINO_CLOSED)
    )
  }

  showSweepsPaused() {
    return (
      this.props.sweepstakes.showInfoModal &&
      sweepsHelper.isSweepsSpecialCode(this.props.sweepstakes, constants.SWEEPS_ERRORS.SWEEPSTAKES_PAUSED)
    )
  }

  showSweepsDisabled() {
    return (
      this.props.sweepstakes.showInfoModal &&
      sweepsHelper.isSweepsSpecialCode(this.props.sweepstakes, constants.SWEEPS_ERRORS.SWEEPSTAKES_DISABLED)
    )
  }
}

function mapStateToProps(state) {
  return {
    sweepstakes: state.sweepstakes
  }
}

function mapDispatchToProps(dispatch) {
  return {
    showInfoModal: bindActionCreators(showSweepsInfoModal, dispatch)
  }
}

export default withRouter(connect(mapStateToProps, mapDispatchToProps)(SweepsOverlay))
