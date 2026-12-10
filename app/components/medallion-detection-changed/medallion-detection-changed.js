import React, { Component } from 'react'
import PropTypes from 'prop-types'
import { withRouter } from 'react-router'
import { connect } from 'react-redux'
import i18n from 'exm-i18n'
import logger from '../../lib/logger'

import Background from '../background/background.component'
import { Welcome } from '../lockscreen-instructions/lockscreen-instructions'
import { Guests } from '../guest/guest.page'

import { atLeastOneActiveSessionOrAuthenticating } from '../../actions/session.actions'

import CSS from './medallion-detection-changed.style.sass'

class MedallionDetectionChanged extends Component {
  render() {
    const {
      isMedallionDetectionAtMaxRange,
      activeAuthentication,
      medallions,
    } = this.props
    const shouldNotHide = this.props.isMedallionDetectionAtMaxRange && !this.props.activeAuthentication
    //logger.debug(`MedallionDetectionChanged medallion detection state changed: shouldNotHide: ${shouldNotHide}, isMedallionDetectionAtMaxRange: ${isMedallionDetectionAtMaxRange}, activeAuthentication: ${activeAuthentication} (locked=false), ${JSON.stringify(medallions)}`)

    return (
      <div className={`medallion-detection-changed ${CSS.container} ${shouldNotHide ? '' : CSS.hidden}`}>
        <Background authStage="locked">
          {shouldNotHide && (
            <div className={CSS.container2}>
              <Welcome>
                {i18n.t('door_locked')}
              </Welcome>
              <Guests filterArray={[]} />
            </div>
          )}
        </Background>
      </div>
    )
  }
}

MedallionDetectionChanged.defaultProps = {
  stateroom: {},
  medallions: {},
  isMedallionDetectionAtMaxRange: false,
}

MedallionDetectionChanged.propTypes = {
  stateroom: PropTypes.object.isRequired,
  medallions: PropTypes.object.isRequired,
  isMedallionDetectionAtMaxRange: PropTypes.bool.isRequired,
}

function mapStateToProps(state) {
  const medallions = state.session.medallions
  const activeAuthentication = atLeastOneActiveSessionOrAuthenticating(medallions)
  return {
    stateroom: state.stateroom, // ExtraGuestOnLockPage: remove?
    medallions, // ExtraGuestOnLockPage: remove?
    isMedallionDetectionAtMaxRange: state.lockscreen.isMedallionDetectionAtMaxRange,
    activeAuthentication,
  }
}

export default withRouter(connect(mapStateToProps)(MedallionDetectionChanged))
