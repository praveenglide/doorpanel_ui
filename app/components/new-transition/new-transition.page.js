import React, { Component } from 'react'
import { bindActionCreators } from 'redux'
import { withRouter } from 'react-router'
import { connect } from 'react-redux'

import { paths } from '../../routes'
import constants from '../../lib/constants'
import { getDeviceId } from '../../lib/messageHelper'
import logger from '../../lib/logger'
import { populateEmptyCredentials } from '../../actions/medallion.actions'

import Background from '../background/background.component'
import AuthenticationStages from '../authentication-stages/authentication-stages'

function grantAccess(medallions) {
  const medallionIds = Object.keys(medallions)
  if ( !medallionIds.length ) {
    return
  }
  return medallionIds.some((medallionId) => {
    return (
      medallions[medallionId] === constants.MEDALLION_ENTER ||
      medallions[medallionId] === constants.ACCESS_GRANTED ||
      medallions[medallionId] === constants.GRANTED
    )
  })
}
function denyAccess(medallions) {
  const medallionIds = Object.keys(medallions)
  if ( !medallionIds.length ) {
    return
  }
  return medallionIds.some((medallionId) => {
    return (
      medallions[medallionId] === constants.ACCESS_DENIED ||
      medallions[medallionId] === constants.DENIED
    )
  })
}

class TransitionPage extends Component {
  checkAccess = (nextProps) => {
    if ( grantAccess(nextProps.medallions) ) {
      // last push in the function wins, so if any denyAccess exist it goes to 
      // either access_denied (if last medallion was false)
      // or lockscreen if it was anything else (0, true)
      this.playAccessGrantedAnimation()
    }
    if ( denyAccess(nextProps.medallions) ) {
      // ExtraGuestOnLockPage - should this be:
      // const currentState = nextProps.medallions[getDeviceId(nextProps.session.incomingData.data)]
      const currentState = nextProps.medallions[getDeviceId(nextProps.session.incomingData.data)]
      if ( currentState === constants.AUTH || currentState === constants.DENIED || currentState === constants.ACCESS_DENIED ) {
        return this.props.history.push(paths.access_denied)
      }
      logger.debug('transition-page - lock()')
      this.props.history.push(paths.lockscreen)
    }
  }
  componentDidMount() {
    const currentDevices = Object.keys(this.props.medallions).length
    if (currentDevices) {
      this.props.populateEmptyCredentials(this.props.medallions)
    }
    this.checkAccess(this.props)
  }
  componentWillReceiveProps(nextProps) {
    this.checkAccess(nextProps)
    const currentDevices = Object.keys(this.props.medallions).length
    const nextDevices = Object.keys(nextProps.medallions).length
    if ((currentDevices !== nextDevices)) {
      this.props.populateEmptyCredentials(nextProps.medallions)
    }
  }
  playAccessGrantedAnimation = () => {
    this.props.history.push(paths.guest)
  }
  render() {
    const { sweepstakes } = this.props
    return (
      <Background useFade>
        <AuthenticationStages
          stage={ constants.AUTHENTICATION_STAGES.STARTED }
          sweepstakes={ sweepstakes } />
      </Background>
    )
  }
}

TransitionPage.defaultProps = {
  medallions: {},
  manifest: {},
  stateroom: {},
  session: {},
  credentials: [],
}

function mapStateToProps(state) {
  return {
    medallions: state.session.medallions,
    manifest: state.manifest,
    stateroom: state.stateroom,
    session: state.session,
    credentials: state.credentials,
    sweepstakes: state.sweepstakes
  }
}

function mapDispatchToProps(dispatch) {
  return {
    populateEmptyCredentials: bindActionCreators(populateEmptyCredentials, dispatch),
  }
}

export default connect(mapStateToProps, mapDispatchToProps)(withRouter(TransitionPage))

