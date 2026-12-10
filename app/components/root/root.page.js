import React, { Component } from 'react'
import { withRouter } from 'react-router'
import { bindActionCreators } from 'redux'
import { connect } from 'react-redux'
import logger from '../../lib/logger'

import config from 'exm-config'

import { offlineModeManifest } from '../../actions/manifest.actions'
import Background from '../background/background.component'

import CSS from './root.style.sass'

import { paths } from '../../routes'

class RootPage extends Component {
  componentDidMount() {   
    this.props.actions.offlineModeManifest()
    if ( config.offlineMode ) {
      return this.nextScreen()
    }
  }
  componentWillReceiveProps(nextProps) {
    if ( nextProps.sessionLoaded ) {
      return this.nextScreen()
    }
  }
  nextScreen () {
    this.props.history.push(paths.lockscreen)
  }
  render() {
    return (
      <Background hideCabinTitle hideStatusContainer hideCabinOccupants>
        <div className={ CSS.progressContainer }>
          <div className={ CSS.progressBar } id="progressBar" style={this.progressBarStyle()}></div>
        </div>
      </Background>
    )
  }

  progressBarStyle () {
    let style = { width: 0, transition: 'width ease 0.5s' }
    const valuesManifest = Object.values(this.props.manifest).filter((item) => item)
    const valuesCabin = Object.values(this.props.cabin).filter((item) => item)

    if ( valuesManifest.length > 1 ) {
      style.width += 50
    }
    if ( valuesCabin.length > 1 ) {
      style.width += 50
    }

    if ( style.width ) {
      style.width += '%'
    }

    return style
  }
}

function mapStateToProps(state) {
  return {
    cabin: state.cabin,
    manifest: state.manifest,
    sessionLoaded: state.session.loaded,
  }
}

function mapDispatchToProps(dispatch) {
  return {
    actions: {
      offlineModeManifest: bindActionCreators(offlineModeManifest, dispatch),
    }
  }
}

export default withRouter(connect(mapStateToProps, mapDispatchToProps)(RootPage))
