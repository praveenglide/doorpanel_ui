import React from 'react'
import { Switch, Route } from 'react-router'

import config from 'exm-config'

import App from './App'
import RootPage from './components/root/root.page'
import LockscreenPage from './components/lockscreen/lockscreen.page'
import RfidPage from './components/rfid/rfid.page'
import GuestPage from './components/guest/guest.page'
import NewTransitionPage from './components/new-transition/new-transition.page'
import AccessDeniedPage from './components/access-denied/access-denied.page'

export default () => {
  if ( config.offlineMode ) {
    return (
      <App>
        <Switch>
          <Route exact path={ paths.root } component={ RootPage } />
          <Route exact path={ paths.lockscreen } component={ RfidPage } />
        </Switch>
      </App>
    );
  }

  return (
    <App>
      <Switch>
        <Route exact path={ paths.root } component={ RootPage } />
        <Route exact path={ paths.lockscreen } component={ LockscreenPage } />
        <Route exact path={ paths.loading } component={ NewTransitionPage } />
        <Route exact path={ paths.guest } component={ GuestPage } />
        <Route exact path={ paths.access_denied} component={ AccessDeniedPage } />
      </Switch>
    </App>
  );
}

export const paths = {
  access_denied: '/access-denied',
  guest: '/guest',
  lockscreen: '/lockscreen',
  loading: '/loading',
  root: '/',
}