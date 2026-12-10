import { combineReducers } from 'redux'
import { routerReducer as router } from 'react-router-redux'

import LockscreenReducer from './lockscreen.reducer'
import ManifestReducer from './manifest.reducer'
import CabinReducer from './cabin.reducer'
import StateroomReducer from './stateroom.reducer'
import MedallionReducer from './medallion.reducer'
import sessionReducer from './session.reducer'
import adminReducer from './admin.reducer'
import credentialsReducer from './credentials.reducer'
import sweepsReducer from './sweeps.reducer'
import prefetchReducer from './prefetch.reducer'

const rootReducer = combineReducers({
  router,
  lockscreen: LockscreenReducer,
  cabin: CabinReducer,
  manifest: ManifestReducer,
  stateroom: StateroomReducer,
  medallion: MedallionReducer,
  session: sessionReducer,
  admin: adminReducer,
  credentials: credentialsReducer,
  sweepstakes: sweepsReducer,
  prefetch: prefetchReducer
})

export default rootReducer
