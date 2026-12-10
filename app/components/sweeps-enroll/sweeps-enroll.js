import React, { Component } from 'react'
import { withRouter } from 'react-router'
import { connect } from 'react-redux'
import { bindActionCreators } from 'redux'
import config from 'exm-config'
import i18n from 'exm-i18n'
import SweepsModal from '../sweeps-modal/sweeps-modal'
import { showSweepsEnrollModal, enrollInSweeps, changeSweepsFtue } from '../../actions/sweeps.actions'
import { SWEEPS_ENROLL_PAGES } from '../../lib/constants'
import medallion from '../../img/sweeps/medallion.png'
import sparkle from '../../img/sweeps/loading-sparkle.gif'
import shadow from '../../img/sweeps/loading-shadow.png'
import CSS from '../../css/sweeps.sass'
import logger from '../../lib/logger'
import { newlineToBr } from '../../lib/sweepsHelper'

// how long before displaying the walkaway confirmation page
const SHOW_WALKAWAY_MIL = 30000

// how long before actually closing the enrollment dialog if they don't confirm they are still there
const WALKAWAY_CLOSE_MIL = 10000

/*
 * Displays the sweepstakes enrollment flow. Contains various sub pages that walk the user through the 
 * enrollment process. The user must tap their medallion to confirm that they want to enroll. Then they
 * must push a button to confirm the confirmation.
 */
class SweepsEnroll extends Component {
  componentDidMount() {
    this.startStillThereTimer()
  }

  componentDidUpdate(prevProps, prevState) {
    const { enrollmentPage } = this.props.sweepstakes;
    if (
      enrollmentPage !== prevProps.sweepstakes.enrollmentPage && 
      [
        SWEEPS_ENROLL_PAGES.CONFIRMATION,
        SWEEPS_ENROLL_PAGES.COMPLETE,
        SWEEPS_ENROLL_PAGES.ENROLL_IN_PROGRESS,
        SWEEPS_ENROLL_PAGES.UNDERAGE,
        SWEEPS_ENROLL_PAGES.SWEEPS_DISABLED,
        SWEEPS_ENROLL_PAGES.CASINO_CLOSED,
      ].includes(enrollmentPage)
    ) {
      this.startStillThereTimer();
    }
  }

  render() {
    if (this.props.sweepstakes.showEnrollModal) {
      let page

      // sweepstakes.enrollmentPage contains which sub page the user is viewing
      switch (this.props.sweepstakes.enrollmentPage) {
        case SWEEPS_ENROLL_PAGES.ENROLLMENT:
          // wants user to touch their medallion
          page = this.renderEnroll()
          break

        case SWEEPS_ENROLL_PAGES.CONFIRMATION:
          // wants user to touch button
          page = this.renderConfirm()
          break

        case SWEEPS_ENROLL_PAGES.COMPLETE:
          // user successfully enrolled
          page = this.renderComplete()
          break

        case SWEEPS_ENROLL_PAGES.ENROLL_IN_PROGRESS:
          // show activity indicator
          page = this.renderActivity()
          break

        case SWEEPS_ENROLL_PAGES.UNDERAGE:
          // displayed when the user who tapped their medallion is too young to play
          page = this.renderSpecial(
            i18n.t('sweeps_underage'),
            i18n.t('sweeps_underage_message'),
            '',
            i18n.t('sweeps_exit'),
            () => this.props.changeSweepsFtue(SWEEPS_ENROLL_PAGES.ENROLLMENT)
          )
          break

        case SWEEPS_ENROLL_PAGES.SWEEPS_DISABLED:
          // displayed if sweeps was disabled in the middle of enrollment (unlikely)
          page = this.renderSpecial(
            i18n.t('sweeps_disabled'),
            i18n.t('sweeps_disabled_message'),
            '',
            i18n.t('sweeps_exit'),
            () => this.props.changeSweepsFtue(SWEEPS_ENROLL_PAGES.ENROLLMENT)
          )
          break
      
        case SWEEPS_ENROLL_PAGES.CASINO_CLOSED:
          // displayed if casino was closed in the middle of enrollment (unlikely)
          page = this.renderSpecial(
            i18n.t('sweeps_casino_closed'),
            i18n.t('sweeps_casino_closed_message'),
            '',
            i18n.t('sweeps_exit'),
            () => this.props.changeSweepsFtue(SWEEPS_ENROLL_PAGES.ENROLLMENT)
          )
          break

        case SWEEPS_ENROLL_PAGES.WALK_AWAY:
          // the enrollment dialog has been up for a while so ask guest if there are still there
          page = this.renderSpecial(
            i18n.t('sweeps_walk_away'),
            i18n.t('sweeps_walk_away_message'),
            '',
            i18n.t('sweeps_confirm'),
            () => this.stillHere()
          )

          this.startWalkAwayTimer()

          break

        case SWEEPS_ENROLL_PAGES.ERROR:
        default:
          logger.error(`sweeps: SweepsEnroll.render(): unexpected value for enrollmentPage: ${this.props.sweepstakes.enrollmentPage}`)
          page = this.renderSpecial(
            i18n.t('sweeps_error'),
            i18n.t('sweeps_error_message'),
            '',
            i18n.t('sweeps_exit'),
            () => this.props.changeSweepsFtue(SWEEPS_ENROLL_PAGES.ENROLLMENT)
          )
          break
      }

      return (
        <SweepsModal>
          { page }
        </SweepsModal>
      )
    }

    return null
  } 

  renderEnroll() {
    return (
      <div className={`${CSS['princess-prizes']} ${CSS['princess-prizes-chevron-down']}`}>
        <div className={CSS['princess-prizes--dismiss-wide']} onClick={() => this.exit()}>
          <div className={CSS['princess-prizes--dismiss-copy']}>{i18n.t('sweeps_no_thanks')}</div>
        </div>
        <div className={CSS['princess-prizes--content']}>
            <div className={CSS['princess-prizes--copy']}>
              {i18n.t('sweeps_opt_in_fee', {optInFeePerDay: this.props.sweepstakes.playResult.Payload.OptInFeePerDay})}
            </div>
            <div className={CSS['princess-prizes--note']}>
              {i18n.t('sweeps_opt_in_fee_message')}
            </div>
            <div className={CSS['princess-prizes--medallion']}>
              <img className={CSS['princess-prizes--medallion-src']} src={medallion} alt=""/>
            </div>
            <div className={CSS['princess-prizes--copy']}>
              {i18n.t('sweeps_touch_to_enroll')}
            </div> 
        </div>
      </div>
    )
  }

  renderConfirm() {
    let remainingDays = this.props.sweepstakes.playResult.Payload.RemainingDays
    let remainingDaysText
    if (remainingDays === 1) {
      remainingDaysText = i18n.t('sweeps_one_remaining_day');
    }
    else {
      remainingDaysText = i18n.t('sweeps_n_remaining_days', { remainingDays });
    }

    return (
      <div className={`${CSS['princess-prizes']} ${CSS['princess-prizes-chevron-up']}`}>
        <div className={CSS['princess-prizes--dismiss-wide']} onClick={() => this.exit()}>
          <div className={CSS['princess-prizes--dismiss-copy']}>{i18n.t('sweeps_no_thanks')}</div>
        </div>
        <div className={CSS['princess-prizes--content']}>
          <div className={CSS['princess-prizes--copy']}>
            {i18n.t('sweeps_opt_in_remaining_days', { optInFee: this.props.sweepstakes.playResult.Payload.OptInFee, remainingDaysText })}
          </div>
          <div className={CSS['princess-prizes--btn-wrap']}>
            <div className={CSS['princess-prizes--btn']} onClick={() => this.confirm()}>
              {i18n.t('sweeps_confirm')}
            </div>
          </div>
        </div>
      </div>
    )
  }

  renderActivity() {
    return (
      <div className={`${CSS['princess-prizes']} ${CSS['princess-prizes-chevron-up']}`}>
        <div className={CSS['princess-prizes--content']}>
          <div className={CSS['princess-prizes--loading']}>
            <div className={CSS['princess-prizes--loading-copy']}>{i18n.t('sweeps_please_wait')}</div>
            <img className={CSS['princess-prizes--loading-img']} src={sparkle} alt=""/>
            <img className={CSS['princess-prizes--loading-img']} src={shadow} alt=""/>
          </div>
        </div>
      </div>
    )
  }

  renderComplete() {
    return (
      <div className={CSS['princess-prizes']}>
        <div className={CSS['princess-prizes--content']}>
          <div className={CSS['princess-prizes--heading']}>
            {newlineToBr(i18n.t('sweeps_congratulations_complete'))}
          </div>
          <div className={CSS['princess-prizes--copy']}>
            {i18n.t('sweeps_congratulations_complete_message')} 
          </div>
          <div className={CSS['princess-prizes--copy']}>
            {i18n.t('sweeps_good_luck')}
          </div>
          <div className={CSS['princess-prizes--spacer']}></div>
          <div className={CSS['princess-prizes--btn']} onClick={() => this.exit()}>
            {i18n.t('sweeps_exit')}
          </div>
        </div>
      </div>
    )
  }

  renderSpecial(title, text1, text2, buttonLabel, onClick) {
    return (
      <div className={`${CSS['princess-prizes']} ${CSS['princess-prizes-pattern']}`}>
        <div className={CSS['princess-prizes--content']}>
          <div className={CSS['princess-prizes--heading']}>
            {title}
          </div>
          <div className={CSS['princess-prizes--copy']}>
            {text1}
          </div>
          <div className={`${CSS['princess-prizes--copy']} ${CSS['princess-prizes--copy-light']}`}>
            {text2}
          </div>
          <div className={CSS['princess-prizes--spacer']}></div>
          <div className={CSS['princess-prizes--btn']} onClick={() => onClick()}>
            {buttonLabel}
          </div>
        </div>
      </div>
    )
  }

  // start a timer that will exit enrollment if the user does not indicate that they are still there
  startWalkAwayTimer() {
    this.autoCloseTimerId = setTimeout(() => {
      logger.info('sweeps: SweepsEnroll.render(): closing SweepsEnroll because walk away timer expired')
      this.exit()
    }, WALKAWAY_CLOSE_MIL)
  }

  // start a timer to show the "Are you still there?" page
  startStillThereTimer() {
    console.log('startStillThereTimer', this.props.sweepstakes.enrollmentPage);
    clearTimeout(this.stillHereTimerId);
    this.stillHereTimerId = setTimeout(() => {
      // save the current enrollment page and show dialog asking if user is still there
      logger.debug('sweeps: SweepsEnroll.startStillThereTimer(): showing walk away dialog on enrollment page')
      this.savedEnrollPage = this.props.sweepstakes.enrollmentPage
      // removing page from flow as per @Alex Sprangers https://gxicloud.slack.com/archives/D0176SVG65B/p1690398738382029
      //this.props.changeSweepsFtue(SWEEPS_ENROLL_PAGES.WALK_AWAY)
      this.exit()
    }, SHOW_WALKAWAY_MIL)
  }

  exit() {
    clearTimeout(this.stillHereTimerId)
    clearTimeout(this.autoCloseTimerId)
    this.props.showEnrollModal(false)
  }

  confirm() {
    const deviceType = this.props.sweepstakes.enrollmentDevice.type
    const deviceId = this.props.sweepstakes.enrollmentDevice.id
    this.props.enrollInSweeps(config.roomId, deviceType, deviceId)
  }

  stillHere() {
    /* guest has indicated that they are still there so cancel the exit timer, start a new walk away timer,
    * and go to where they left off in the enrollment process */
    logger.debug('sweeps: SweepsEnroll.stillHere(): guest is still here')
    clearTimeout(this.autoCloseTimerId)
    this.props.changeSweepsFtue(this.savedEnrollPage)
    this.startStillThereTimer()
  }
}

function mapStateToProps(state) {
  return {
    session: state.session,
    sweepstakes: state.sweepstakes
  }
}

function mapDispatchToProps(dispatch) {
  return {
    showEnrollModal: bindActionCreators(showSweepsEnrollModal, dispatch),
    enrollInSweeps: bindActionCreators(enrollInSweeps, dispatch),
    changeSweepsFtue: bindActionCreators(changeSweepsFtue, dispatch)
  }
}

export default withRouter(connect(mapStateToProps, mapDispatchToProps)(SweepsEnroll))
