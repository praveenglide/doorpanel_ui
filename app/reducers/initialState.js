import { SWEEPS_ENROLL_PAGES } from '../lib/constants'

function defineInitialState() {
  return {
    admin: {
      adminMode: false,
      logs: []
    },
    stateroom: {
      id: '',
      title: '',
      guests: [],
      isDoNotDisturb: false,
      isDoNotDisturbError: false,
      isDoNotDisturbLoading: false,
      isServiceRoomRequested: false,
      isServiceRoomError: false,
      isServiceRoomLoading: false,
      todaysCelebrations: [],
      editMode: false,
    },
    lockscreen: {
      isFetchAttributesError: false,
      isMedallionDetectionAtMaxRange: false,
    },
    manifest: {
      manifestCollection: null,
      serviceEndpointsAndAttributes: null,
      themeModelsByThemeKey: null,
      fontUrlByFontName: {},
      imageUrls: {},
    },
    cabin: {
      occupancy: [],
    },
    medallion: {
      guestInfo: {},
    },
    session: {
      incomingData: {},
      medallions: {},
      loaded: false,
      rfidReset: false,
      rfidAccessGranted: false,
      medallionNear: false,
    },
    credentials: [],
    sweepstakes: {
      enabled: false,
      enrollmentDevice: {
        type: null,
        id: null
      },
      enrollmentInFlight: false,
      showEnrollModal: false,
      enrollmentPage: SWEEPS_ENROLL_PAGES.ENROLLMENT,
      enrollResult: null,
      playQueue: [],
      playResult: [],
      showWinModal: false,
      showInfoModal: false,
      infoModalType: null,
      playMessage: null,
      currentPlayMedallionId: null,
      isOptedIn: false,
    }
  }
}

export default defineInitialState()
