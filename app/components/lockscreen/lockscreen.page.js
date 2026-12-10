import React, { Component } from 'react'
import { withRouter } from 'react-router'
import { bindActionCreators } from 'redux'
import { connect } from 'react-redux'

import config from 'exm-config'
import i18n from 'exm-i18n'

import logger from '../../lib/logger'

import { fetchAttributesError } from '../../actions/lockscreen.actions'
import { lock } from '../../actions/session.actions'

import Background from '../background/background.component'
import LockscreenInstructions from '../lockscreen-instructions/lockscreen-instructions'

import CSS from './lockscreen.style.sass'

class LockscreenPage extends Component {
  componentDidMount() {
    this.props.actions.lock()
  }

  componentWillMount() {
    if (config.offlineMode) {
      return
    }

    if (!this.props.stateroom.guests || !this.props.stateroom.guests.length) {
      this.props.actions.fetchAttributesError(true)
      logger.info('Cannot retrieve cabin attributes from XOS')
    } else {
      this.props.actions.fetchAttributesError(false)
    }
  }

  render() {
    return (
      <div className={CSS.container}>
        <Background useFade>
          <LockscreenInstructions />
        </Background>
      </div>
    )
  }
}

function mapStateToProps(state) {
  return {
    stateroom: state.stateroom,
    lockscreen: state.lockscreen,
    manifest: state.manifest,
    session: state.session,
    sweepstakes: state.sweepstakes,
    medallions: state.session.medallions,
  }
}

function mapDispatchToProps(dispatch) {
  return {
    actions: {
      fetchAttributesError: bindActionCreators(fetchAttributesError, dispatch),
      lock: bindActionCreators(lock, dispatch),
    }
  }
}

export default withRouter(connect(mapStateToProps, mapDispatchToProps)(LockscreenPage))
