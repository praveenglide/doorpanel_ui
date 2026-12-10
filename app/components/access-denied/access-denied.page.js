import React, { Component } from 'react'
import { withRouter } from 'react-router'
import { connect } from 'react-redux'
import i18n from 'exm-i18n'

import config from 'exm-config'

import Background from '../background/background.component'
import { Welcome, PrincessLogo } from '../lockscreen-instructions/lockscreen-instructions'

import { paths } from '../../routes'

import logger from '../../lib/logger'

class AccessDenied extends Component {
  constructor() {
    super()
    this.timeout = null
  }

  componentDidMount() {
    this.timeout = setTimeout(() => {
      logger.debug('access denied - lock()')
      this.props.history.push(paths.lockscreen)
    }, config.sessionTimeout)
  }

  componentWillUnmount() {
    clearTimeout(this.timeout)
    this.timeout = null
  }

  render() {
    return (
      <Background useFade authStage="denied">
        <Welcome>
          {i18n.t('access_denied')}
        </Welcome>
        <PrincessLogo />
      </Background>
    )
  }
}

function mapStateToProps(state) {
  return {
    stateroom: state.stateroom,
  }
}

export default connect(mapStateToProps)(withRouter(AccessDenied))
