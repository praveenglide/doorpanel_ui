import React, { Component } from 'react'
import { bindActionCreators } from 'redux'
import { withRouter } from 'react-router'
import { connect } from 'react-redux'

import config from 'exm-config'
import logger from './lib/logger'

import { paths } from './routes'
import constants from './lib/constants'
import { getDeviceId } from './lib/messageHelper'

import MedallionDetectionChanged from './components/medallion-detection-changed/medallion-detection-changed'
import AdminContainer from './components/admin-container/admin-container.component'
import { atLeastOneActiveSession } from './actions/session.actions'
import { getSweepsStatus } from './actions/sweeps.actions'
import SweepsOverlay from './components/sweeps-overlay/sweeps-overlay'

import VideoWithFPS from './lib/video-fps'

class App extends Component {
  state = {
    appIsPackaged: true,
  }
  logTouch = (e) => {
    let x, y;
    if (e.type == 'touchstart' || e.type == 'touchmove' || e.type == 'touchend' || e.type == 'touchcancel') {
      var touch = e.touches[0] || e.changedTouches[0];
      x = touch.pageX;
      y = touch.pageY;
    } else if (e.type == 'mousedown' || e.type == 'mouseup' || e.type == 'mousemove' || e.type == 'mouseover' || e.type == 'mouseout' || e.type == 'mouseenter' || e.type == 'mouseleave') {
      x = e.clientX;
      y = e.clientY;
    }
    logger.debug(`event ${e.type} detected, x:${x} y:${y}`);
  }
  ///*
  componentDidMount() {
    if (config.logMouseEvents) {
      document.addEventListener('mousedown', this.logTouch);
      document.addEventListener('mousemove', this.logTouch);
      document.addEventListener('mouseup', this.logTouch);
      document.addEventListener('touchstart', this.logTouch);
      document.addEventListener('touchmove', this.logTouch);
      document.addEventListener('touchend', this.logTouch);
    }
    window.electronAPI.getAppIsPackaged().then((appIsPackaged) => {
      logger.debug(`appIsPackaged: ${appIsPackaged}`)
      this.setState({ appIsPackaged })
    });

    // get sweeps status on bootup and every once in a while (note if the sweeps server is unreachable, sweeps will be disabled)
    logger.debug(`offline: ${config.offlineMode}, enableSweeps: ${config.enableSweeps}`);
    if (!config.offlineMode) {
      config.enableSweeps ? this.props.getSweepsStatus() : null;
      logger.debug(`sweeps: will poll server for sweeps status every ${config.sweepsStatusPoll} milliseconds`);
      clearInterval(window.sweepsStatusInterval);
      window.sweepsStatusInterval = setInterval(() => {
        if (config.enableSweeps) {
          logger.info('sweeps: polling for sweepstakes status')
          this.props.getSweepsStatus()
        } else {
          logger.info('sweeps: polling is disabled');
        }
      }, config.sweepsStatusPoll || 600000);
    }
  }
  componentWillUnmount() {
    if (config.logMouseEvents) {
      document.removeEventListener('mousedown', this.logTouch);
      document.removeEventListener('mousemove', this.logTouch);
      document.removeEventListener('mouseup', this.logTouch);
      document.removeEventListener('touchstart', this.logTouch);
      document.removeEventListener('touchmove', this.logTouch);
      document.removeEventListener('touchend', this.logTouch);
    }
    clearInterval(window.sweepsStatusInterval);
  }
  //*/

  componentWillReceiveProps(nextProps) {
    if (config.offlineMode) {
      return
    }

    const pathname = nextProps.history.location.pathname

    if (!Object.keys(nextProps.session.medallions).length) {
      logger.debug('App.lock() 1');
      return this.lock(pathname)
    }

    const incomingData = nextProps.session.incomingData.data

    if (!incomingData) {
      logger.debug('App.lock() 2');
      return this.lock(pathname)
    }

    // If a medallion leaves and there are no others authenticated, lock.
    //console.log('CODY data.access 2', incomingData.access);
    // ExtraGuestOnLockPage: !atLeastOneActiveSession(nextProps.session.medallions)
    //if (!atLeastOneActiveSession(this.props.session.medallions) && incomingData.access === constants.MEDALLION_LEAVE) {
    if (!atLeastOneActiveSession(nextProps.session.medallions) && incomingData.access === constants.MEDALLION_LEAVE) {
      logger.debug('App.lock() 3');
      return this.lock(pathname)
    }

    // If rfid is used to authenticate, ensure session timeout is honored even if other medallion is still (stuck) authenticating
    if (nextProps.session.rfidReset) {
      logger.debug('App.lock() 4');
      return this.lock(pathname)
    }

    const medallionId = getDeviceId(incomingData)
    const currentState = this.props.session.medallions[medallionId]
    const newState = nextProps.session.medallions[medallionId]
    // If new state is access denied, show access denied screen.
    if ((newState === constants.ACCESS_DENIED || newState === constants.DENIED) && pathname !== paths.access_denied) {
      logger.debug('App.lock() 5 - access-denied');
      return this.props.history.push(paths.access_denied)
    }

    if (newState === constants.ACCESS_DENIED && currentState === constants.ACCESS_GRANTED) {
      logger.debug('App.lock() 6');
      return this.lock(pathname)
    }

    // If current path is access denied, and a new event comes up, restart flow.
    if (newEventFromAccessDeniedScreen(newState) && pathname === paths.access_denied) {
      const currentStateIsDenied = currentState === constants.ACCESS_DENIED || currentState === constants.DENIED
      const newStateIsGranted = newState === constants.GRANTED || newState === constants.ACCESS_GRANTED || newState === constants.AUTH

      if (currentStateIsDenied && newStateIsGranted && pathname !== paths.loading) {
        logger.debug('App.loading() 1');
        return this.props.history.push(paths.loading)
      }

      logger.debug('App.lock() 7');
      return this.lock(pathname)
    }

    if (
      // every medallion entry is 'AUTH' or '1' (MEDALLION_ENTER)
      (isAuthenticating(nextProps.session.medallions) && (pathname === paths.lockscreen || pathname === paths.access_denied)) ||
      // ExtraGuestsOnLockPage = should rfidEventInOnlineMode filter RFID?
      // some medallions are: true / false 
      (rfidEventInOnlineMode(nextProps.session.medallions) && pathname === paths.lockscreen)
    ) {
      logger.debug('App.loading() 2');
      return this.props.history.push(paths.loading)
    }
  }

  lock(pathname) {
    logger.debug(`App - lock() ${pathname} ${JSON.stringify(this.props.session)}`);
    if (pathname === paths.root || pathname === paths.lockscreen) {
      return
    }

    this.props.history.push(paths.lockscreen)
  }

  render() {
    return (
      <div id="app" className={`app ${this.state.appIsPackaged ? '' : 'develop'}`}>
        { config.showVideoFPS ? <VideoWithFPS /> : null }
        <MedallionDetectionChanged />
        {this.props.children}
        { config.showOnScreenLogging ? <AdminContainer /> : null }
        <SweepsOverlay />
      </div>
    )
  }
}

function mapStateToProps(state) {
  return {
    session: state.session
  }
}

function mapDispatchToProps(dispatch) {
  return {
    getSweepsStatus: bindActionCreators(getSweepsStatus, dispatch)
  }
}

export default connect(mapStateToProps, mapDispatchToProps)(withRouter(App))

// TODO: extract this into session/medallion models
function isAuthenticating(medallions) {
  const medallionIds = Object.keys(medallions)

  if (!medallionIds.length) {
    return
  }

  return medallionIds.every((id) => {
    return (
      medallions[id] === constants.AUTH ||
      medallions[id] === constants.MEDALLION_ENTER
    )
  })
}

function rfidEventInOnlineMode(medallions) {
  const medallionIds = Object.keys(medallions)

  if (!medallionIds.length) {
    return
  }

  return medallionIds.some((id) => {
    return (
      medallions[id] === constants.GRANTED ||
      medallions[id] === constants.DENIED ||
      medallions[id] === constants.ACCESS_DENIED ||
      medallions[id] === constants.ACCESS_GRANTED
    )
  })
}

function newEventFromAccessDeniedScreen(newState) {
  return newState === constants.ACCESS_GRANTED ||
    newState === constants.GRANTED ||
    newState === constants.AUTH ||
    newState === constants.MEDALLION_ENTER
}
