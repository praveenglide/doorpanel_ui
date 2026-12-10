import React from 'react'
import ReactDOM from 'react-dom';
import { Provider } from 'react-redux'
import { HashRouter, BrowserRouter, Route, Switch } from 'react-router-dom'

import config from 'exm-config'
import i18n from 'exm-i18n'

import { createUncaughtExceptionObject } from './lib/clickstreamHelper.js'
import logger from './lib/logger.js'
import configureStore from './store/configureStore.js'
import { setupAxiosInstance, generateAuthToken } from './services/httpRequest.js'

import {
  CREDENTIAL_REMOVE_ALL_EVENT,
  NEXT_POLLING_MIN_INTERVAL,
  NEXT_POLLING_VARIATION,
  DATA_REFRESH_INTERVAL,
} from './lib/constants.js'
import {
  registerTranslationsFromFile,
} from './lib/translations.js'
import { setupMemoryLogging } from './lib/memory.renderer.js'

import { 
  toggleOccupancy, 
  getUsersLocation,
  updateLocalDNDServiceRoom,
  updateCabinStatus,
} from './actions/cabin.actions.js'
import { fetchManifestAction } from './actions/manifest.actions.js'
import { incomingData, sessionFinishedLoading, delayedDebouncedMqttEventHandler } from './actions/session.actions.js'
import { enableAdminMode, disableAdminMode } from './actions/admin.actions.js'
import { fetchSweepsIsOptedIn } from './actions/sweeps.actions.js'
import { fetchPersonalDetails, fetchGuestEntitlements } from './actions/stateroom.actions.js'

import { paths } from './routes.js';

import App from './App.js'
import RootPage from './components/root/root.page.js'
import LockscreenPage from './components/lockscreen/lockscreen.page.js'
import RfidPage from './components/rfid/rfid.page.js'
import GuestPage from './components/guest/guest.page.js'
import NewTransitionPage from './components/new-transition/new-transition.page.js'
import AccessDeniedPage from './components/access-denied/access-denied.page.js'

import './css/app.global.sass'
import './fonts/Red_Hat_Display/static/stylesheet.css'
import './css/animation.global.sass'

import AuthMock from './services/mocks/auth.json'

const uncaughtExceptionHandler = (message, source, lineno, colno, error) => {
  try {
    const clickstream = window.electronAPI.clickstream;
    logger.fatal(`ERROR: renderer JS Uncaught Exception ${message} ${source} ${lineno} ${colno} ${error}`);

    if (!clickstream) {
      return;
    }

    const errorObj = createUncaughtExceptionObject(error);
    // creates the event for later sending, rather than sending right away, to prevent error flood
    const event = clickstream.createEvent("incident", errorObj);
    //event.send();
  } catch (e) { console.log('ERROR: uncaughtExceptionHandler', e) }
}
window.onerror = uncaughtExceptionHandler;

class AppErrorBoundary extends React.Component {
  constructor(props) {
    super(props);
    this.state = { hasError: false, error: null };
  }

  static getDerivedStateFromError(error) {
    return { hasError: true, error };
  }

  componentDidCatch(error, info) {
    logger.error(`React error boundary caught: ${error} ${info}`);
  }

  render() {
    if (this.state.hasError) {
      return <div>Oops! Something went wrong: {String(this.state.error)}</div>;
    }
    return this.props.children;
  }
}

const init = function () {
  let timer = void 0; // Keep timer declaration
  let sessionStarted = false;

  // Setup configuration
  window.electronAPI.getConfigIPC()
    .then((globalConfig) => {
      // prevent prototype pollution
      const { __proto__, constructor, prototype, ...safeGlobalConfig } = (globalConfig || {});
      Object.assign(config, safeGlobalConfig);
      // setup config changes from main process to renderer
      // via setupConfigInterval
      window.electronAPI.onConfigFetch((newConfig) => {
        logger.debug(`onConfigFetch ${JSON.stringify(newConfig, null, 2)}`);
        // prevent prototype pollution
        const { __proto__, constructor, prototype, ...safeNewConfig } = (newConfig || {});
        Object.assign(config, safeNewConfig);
      });

      // Setup libraries
      setupMemoryLogging(); // Debug, memory logging
      setupAxiosInstance({ config, logger }); // Axios

      if (config.enableRendererWatchdog) {
        setInterval(() => {
          window.electronAPI.sendRendererWatchdogPing();
        }, 5000);
      }

      return registerTranslationsFromFile()
    })
    .then(() => {
      // Setup store
      const store = configureStore();
      window.store = store;

      // Setup app
      window.electronAPI.onEvent((data) => {
        try {
          logger.debug(`onEvent ${JSON.stringify(data)}`)
          if (data?.type === CREDENTIAL_REMOVE_ALL_EVENT) {
            logger.debug('Clearing frame cache.');
            window.electronAPI.clearCache();

            if (!config.offlineMode) {
              initialize();
            }
          }
          store.dispatch(incomingData(data));
        } catch (e) {
          logger.error(`onEvent incomingData error: ${e}`);
        }
      });

      window.electronAPI.onLogBatch((data) => {
        data.forEach((msg) => console.log(msg));
        store.dispatch({ type: 'APPEND_LOGS', payload: data });
      });

      // occupancy no longer in use, this can probably be commented out, but not sure if anywhere uses lok8ServerSocketOn
      /*
      // depreciated as per @ccongdon https://gxicloud.slack.com/archives/C06FM4KRMRP/p1712868801387519?thread_ts=1712841078.503919&cid=C06FM4KRMRP
      // undepreciated as per @sachin https://gxicloud.slack.com/archives/DHHUE4SGP/p1759762978798039
      */
      window.electronAPI.onMqttInRoom((data) => {
        logger.debug(`[OCCUPANCY] onMqttinRoom ${JSON.stringify(data)}, toggling occupancy`);
        store.dispatch(toggleOccupancy(data));
        const state = store.getState();
        const userCredentials = state.credentials.find(
          (credential) => (credential?.information?.uiid || "") === data.userId
        );

        if (userCredentials) {
          const userLocation = {
            minor: userCredentials.minor,
            major: userCredentials.major,
            inStateroom: data.inStateroom,
          };

          if (config.lok8ServerSocketOn) {
            //events will be forwarded to the panel-app *only* when the switch is present
            window.electronAPI.sendMedallionLocation(JSON.stringify(userLocation));
          }
        }
      });

      window.electronAPI.onMqttCabinRestriction((data) => {
        //console.log("data", data);
        const { restrictionName, _operation } = data || {};

        if (!config.disableMqttCabinRestrictionStatus) {
          let isDoNotDisturb = store.getState().stateroom.isDoNotDisturb;
          let isServiceRoomRequested = store.getState().stateroom.isServiceRoomRequested;

          if (restrictionName === 'DoNotDisturb') {
            if (_operation === 'created') {
              isDoNotDisturb = true;
              isServiceRoomRequested = false;
            }
            if (_operation === 'deleted') {
              isDoNotDisturb = false;
            }
          }
          if (restrictionName === 'ServiceNow') {
            if (_operation === 'created') {
              isServiceRoomRequested = true;
              isDoNotDisturb = false;
            }
            if (_operation === 'deleted') {
              isServiceRoomRequested = false;
            }
          }
          store.dispatch(updateCabinStatus(isDoNotDisturb, isServiceRoomRequested));
        }

        if (
          ['DoNotDisturb', 'ServiceNow', 'Isolation'].includes(restrictionName) &&
          ['created', 'deleted'].includes(_operation) &&
          config.enableCabinDescriptionOnMqttEvent
        ) {
          store.dispatch(delayedDebouncedMqttEventHandler('onMqttCabinRestriction'));
        }
      });
      /*
      window.electronAPI.onMqttDoorEvent(() => {

      })
      */
      // debug - window.updateNow()
      window.updateNow = () => {
        store.dispatch(updateLocalDNDServiceRoom('updateNow'));
      };

      // Start rendering app
      if (!config.offlineMode) {
        initialize();
        if (config.testClickstream) {
          logger.debug('sending generated testClickstream event');
          window.electronAPI.clickstream.createEvent('incident', {
            actiontype: 'error',
            source: '(testClickstream) sending generated clickstream event from app/index.js in panel-ui',
            error_desc: 'error_desc',
            error_title: 'error_title',
          });
        }
      } else {
        window.electronAPI.sendSessionStarted('true');
        store.dispatch(sessionFinishedLoading());
      }
      //logger.debug(`renderLayer index.js ${JSON.stringify(config.offlineMode)}`);
      const offlineMode = config.offlineMode;

      ReactDOM.render(
        <AppErrorBoundary>
          <Provider store={store}>
            <HashRouter>
              <App>
                <Switch>
                  <Route exact path={paths.root} component={RootPage} />
                  <Route exact path={paths.lockscreen} component={offlineMode ? RfidPage : LockscreenPage} />
                  <Route exact path={paths.loading} component={NewTransitionPage} />
                  <Route exact path={paths.guest} component={GuestPage} />
                  <Route exact path={paths.access_denied} component={AccessDeniedPage} />
                </Switch>
              </App>
            </HashRouter>
          </Provider>
        </AppErrorBoundary>,
        document.getElementById('root')
      );
    })
    .catch((error) => {
      logger.error(`Error initializing app: ${error}`);
    });

  function initialize() {
    logger.debug("___ initialize ___");

    if (config.showOnScreenLogging) {
      window.store.dispatch(enableAdminMode());
    } else {
      window.store.dispatch(disableAdminMode());
    }

    clearTimeout(timer);

    (config.forceMockData && !config.accessToken ? Promise.resolve(AuthMock) : generateAuthToken({ config, logger }))
      .then((token) => {
      logger.debug("___ initialize ___ 1");
        const { access_token } = token || {};
        window.electronAPI.storeXOSSessionCookie(access_token); // Store in session (passed in a header during profile image fetching)
        return Promise.all([
          window.store.dispatch(fetchManifestAction()),
          //window.store.dispatch(fetchCabinDescription()), // fetched via updateLocalDNDServiceRoom below instead
          window.store.dispatch(updateLocalDNDServiceRoom("fromInit")),
          config.enableSweeps ? window.store.dispatch(fetchSweepsIsOptedIn()) : Promise.resolve(), // Fetches the PP icon in the upper right corner
        ]);
      })
      .then(() => {
        logger.debug("___ initialize ___ 2");
        // Fetch personal details and guest entitlements
        return Promise.all([
          window.store.dispatch(getUsersLocation()), // occupancy
          window.store.dispatch(fetchPersonalDetails()), // Needs cabinDescription/updateLocalDNDServiceRoom
          // todo: uncomment below for SSV theming
          //window.store.dispatch(fetchGuestEntitlements()), // Needs cabinDescription/updateLocalDNDServiceRoom
        ]);
      })
      .catch((error) => {
        //console.log(error)
        logger.debug(`initialize() error details: ${JSON.stringify(error)}`);
        logger.error(`initialize() error: ${JSON.stringify(error?.config?.url || error)}`);
      })
      .then(() => {
        logger.debug("___ initialize.finally ___");
        startSession();
        window.store.dispatch(sessionFinishedLoading());
        timer = setTimeout(
          initialize,
          randomize(
            config.dataRefreshInterval || 3600000, // Default 3600000 via lib/constants OPTIONS_DEFINITONS ingested by parseArguments, but putting this here just in case
            NEXT_POLLING_MIN_INTERVAL,
            NEXT_POLLING_VARIATION
          )
        );
      });
  }

  function randomize(seed, minSeed, variation) {
    const min = Math.max(seed, minSeed) * (1 - variation);
    const max = Math.max(seed, minSeed) * (1 + variation);
    const random = Math.floor(Math.random() * (max - min)) + min;
    logger.info(`Next refresh in: ${random} ms`);
    return random;
  }

  function startSession() {
    if (!sessionStarted) {
      sessionStarted = true;
      window.electronAPI.sendSessionStarted("true");
    }
  }
};

// Start the app
init();