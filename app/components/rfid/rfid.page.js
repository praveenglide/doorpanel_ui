import React, { Component } from 'react'
import PropTypes from 'prop-types'
import { withRouter } from 'react-router'
import { bindActionCreators } from 'redux'
import { connect } from 'react-redux'
import i18n from 'exm-i18n'

import config from 'exm-config'

import { lock, atLeastOneActiveSession } from '../../actions/session.actions'
import { GRANTED, DENIED, MEDALLION_DEVICE, AUTH_EVENT_TYPE, AUTHENTICATION_STAGES } from '../../lib/constants'

import LockscreenInstructions from '../lockscreen-instructions/lockscreen-instructions'
import AuthenticationStages from '../authentication-stages/authentication-stages'
import Background from '../background/background.component'
import { Welcome, PrincessLogo } from '../lockscreen-instructions/lockscreen-instructions'

import CSS from './rfid.style.sass'

const DEFAULT = 'DEFAULT'
const LOADING = 'LOADING'

const MEDALLION_STATES = {
  '0': DEFAULT,
  '1': GRANTED,
  true: GRANTED,
  false: DENIED,
}

class RfidPage extends Component {
  constructor(props) {
    super(props)
    this.timer = void 0
    this.deviceType = null
    this.state = { rfidData: DEFAULT }
  }
  setPageTimeout = (type = null) => {
    if ( this.timer ) {
      clearTimeout(this.timer)
    }
    let timeout = this.deviceType === MEDALLION_DEVICE ? config.medallionSessionTimeout : config.sessionTimeout
    if ( type && type === AUTH_EVENT_TYPE ) {
      timeout = config.medallionAuthenticationTimeout
    }
    this.timer = setTimeout(() => {
      this.props.actions.lock()
    }, timeout)
  }
  componentWillReceiveProps(nextProps) {
    const data = nextProps.session.incomingData.data || {}
    const type = nextProps.session.incomingData.type || ''
    if ( type === AUTH_EVENT_TYPE ) {
      if (this.state.rfidData !== GRANTED) {
        this.setPageTimeout(type)
        return this.setState({ rfidData: LOADING })
      }
      return
    }
    const access = MEDALLION_STATES[data.access] || data.access
    const rfidData = access || DEFAULT
    const activeSession = atLeastOneActiveSession(nextProps.session.medallions)
    if ( activeSession ) {
      return
    }
    if ( rfidData === GRANTED || rfidData === DENIED ) {
      this.deviceType = data && data.deviceType
      this.setPageTimeout()
    }
    this.setState({ rfidData })
  }
  render() {
    return (
      <Background
        useFade
        hideCabinOccupants
        authStage={
          this.state.rfidData === DENIED ? 'locked' :
          this.state.rfidData === GRANTED ? 'unlocked' :
          this.state.rfidData === LOADING ? 'dots' : 
          'normal'
        }
      >
        { this.getAuthenticationContent() }
      </Background>
    )
  }

  getAuthenticationContent() {
    /* TODO: Get name from event on AuthenticationStages. */
    switch (this.state.rfidData) {
      case LOADING:
        return <AuthenticationStages stage={ AUTHENTICATION_STAGES.STARTED } name={''} />
      case GRANTED:
        return <AuthenticationStages stage={ AUTHENTICATION_STAGES.GRANTED } name={''} />
      case DENIED:
        return (
          <div className={ CSS.content }>
            <Welcome>
              {i18n.t('access_denied')}
            </Welcome>
            <PrincessLogo />
          </div>
        )
      default:
        return <LockscreenInstructions />
    }
  }
}

RfidPage.propTypes = {
  session: PropTypes.object,
  actions: PropTypes.object,
}

RfidPage.defaultProps = {
  session: {
    incomingData: {},
    medallions: {},
  },
  actions: {
    lock: Function.prototype,
  },
}

export default connect(mapStateToProps, mapDispatchToProps)(withRouter(RfidPage))

function mapDispatchToProps(dispatch) {
  return {
    actions: {
      lock: bindActionCreators(lock, dispatch),
    },
  }
}

function mapStateToProps(state) {
  return {
    session: state.session,
  }
}
