import React, { Component } from 'react'
import { withRouter } from 'react-router'
import { connect } from 'react-redux'
import { bindActionCreators } from 'redux'
import SweepsModal from '../sweeps-modal/sweeps-modal'
import { showSweepsWinModal } from '../../actions/sweeps.actions'
import CSS from '../../css/sweeps.sass' // global sweeps styles
import { SWEEPS_MODAL_CLOSE_DELAY } from '../../lib/constants'
import logger from '../../lib/logger'
import i18n from 'exm-i18n'
import { newlineToBr } from '../../lib/sweepsHelper'

/*
 * Shown when user wins a sweepstakes prize.
 */
class SweepsWin extends Component {
  componentDidMount() {
    // set a timer to auto-close this modal if the user does not tap the close button themselves
    this.exitTimeout = setTimeout(() => this.exit(), SWEEPS_MODAL_CLOSE_DELAY);
  }
  componentWillUnmount() {
    clearTimeout(this.exitTimeout);
  }
  render() {
    logger.debug('sweeps: SweepsWin.render()')

    const { image, description, winningName } = this.props;
    const winTitle = winningName ? newlineToBr(i18n.t('sweeps_congratulations', { guestName: winningName })) : i18n.t('sweeps_congratulations_rfid')

    return (
      <SweepsModal
        title={winTitle}
      >
        <div className={CSS['princess-prizes']}>
          <div className={CSS['princess-prizes--content']}>
            <div className={CSS['princess-prizes--prize']}>
              <img className={CSS['princess-prizes--prize-src']} src={image} alt=""/>
            </div>
            <div className={CSS['princess-prizes--copy-sm'] }>
              {description}
            </div>
            <div className={CSS['princess-prizes--spacer']}></div>
            <div className={CSS['princess-prizes--btn']} onClick={() => this.exit()}>
              {i18n.t('sweeps_exit')}
            </div>
          </div>
        </div>
      </SweepsModal>
    )
  }

  exit() {
    this.props.showSweepsWinModal(false)
  }
}

function mapStateToProps(state) {
  const [mId, mMajor, mMinor] = `${state.sweepstakes.currentPlayMedallionId}`.split('-')
  const winningCredential = (state.credentials || []).find(({ id, major, minor }) => id === mId && major === mMajor && minor === mMinor)
  const winningCredentialInfo = (winningCredential && winningCredential.information || {})
  const { 'first-name': firstName = '', 'last-name': lastName = '' } = winningCredentialInfo;
  const winningName = firstName;
  const prizeData = (state.sweepstakes.playResult && state.sweepstakes.playResult.Payload && state.sweepstakes.playResult.Payload.Prize || {})
  const { 'PrizeImage': image, 'PanelDescription': description } = prizeData
  return {
    image,
    description,
    winningCredential,
    winningName,
  }
}

function mapDispatchToProps(dispatch) {
  return {
    showSweepsWinModal: bindActionCreators(showSweepsWinModal, dispatch)
  }
}

export default withRouter(connect(mapStateToProps, mapDispatchToProps)(SweepsWin))
