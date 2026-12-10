// on change, make sure you update preload.js too since it can't require modules without breaking sandbox

const DEFAULT_LOG_LEVEL = 'ERROR'
const LOG_LEVELS = {
  NONE: 0,
  DEBUG: 1,
  INFO: 2,
  WARN: 3,
  ERROR: 4,
  FATAL: 5,
}

const PICTURE_SIZES = {
  SMALL: 'small',
  LARGE: 'large',
  EXTRA_LARGE: 'extraLarge',
}

const AUTHENTICATION_STAGES = {
  STARTED: 'started',
  GRANTED: 'granted',
}

const CELEBRATION_ORIGINS = {
  AUTHENTICATING: 'AUTHENTICATING',
  GRANTED: 'GRANTED',
}

const SWEEPS_ENROLL_PAGES = {
  ENROLLMENT: 1,
  CONFIRMATION: 2,
  ENROLL_IN_PROGRESS: 3,
  COMPLETE: 4,
  UNDERAGE: 5,
  SWEEPS_DISABLED: 6,
  CASINO_CLOSED: 7,
  WALK_AWAY: 8,
  ERROR: 9
}

const SWEEPS_RESPONSE_VALUES = {
  SUCCESS: 'Success',
  ERROR: 'Error'
}

const SWEEPS_INFO_MODAL_TYPES = {
  LOSE: 1,
  BRB: 2,
  DISABLED: 3,
  CASINO_CLOSED: 4
}

const SWEEPS_ERRORS = {
  REQUIRED_FIELD_MISSING: 1,
  BAD_INPUT_FORMAT: 2,
  BAD_ACTION_NAME: 3,
  GAME_PROPERTIES_NOT_FOUND: 4,
  BAD_IDENTIFIER: 5,
  GUEST_NOT_FOUND: 6,
  ERROR_RETRIEVING_GUEST_STATUS: 7,
  ROOM_NOT_ENROLLED: 8,
  GAME_SERVER_INACTIVE: 9,
  UNDERAGE_GUEST: 10,
  CASINO_CLOSED: 11,
  SHIPSTAR_ERROR: 12,
  UNEXPECTED_ERROR: 13,
  GUEST_ALREADY_ENROLLED: 14,
  BAD_REST_TOKEN: 15,
  SWEEPSTAKES_PAUSED: 16,
  SWEEPSTAKES_DISABLED: 17,
  AUTO_ENROLLED_PREMIER: 18,
  SERVICE_ERROR: 99
}

const SWEEPS_PLAY_STATES = {
  READY: 1,
  REQUEST_IN_FLIGHT: 2,
  PLAYED: 3,
  INVALID_PLAYER: 4
}

const ROOM_ID_PATH = '/opt/panel-ui/scripts/doorname.txt'

const OAUTH_USER = 'DoorPanel'
const OAUTH_PASSWORD = 'Ad239DSH9230'

const MQTT_USER = 'admin'
const MQTT_PASSWORD = 'Tr1d3nt'

const SESSION_TIMEOUT = 5000
const MEDALLION_SESSION_TIMEOUT = 12000
const MEDALLION_AUTHENTICATION_TIMEOUT = 20000

const SHOW_GUEST_NAMES_ON_LOCK_SCREEN = 1
const ROOM_ID = 'M420'

const TRANSLATIONS_FILE_PATH = '/opt/panel-ui/scripts/offline-translations.json'
const TRANSLATIONS_LANGUAGE = 'en'

const LOG_DIR = '/var/log/panel-ui'
const LOG_FONT_SIZE = 14
const LOG_BUFFER_SIZE = 100
const DEFAULT_LOG_RETENTION = 72

const NETWORK_ERROR_RETRY_COUNT = 3
const NETWORK_ERROR_RETRY_INTERVAL = 15000

const REQUEST_TIMEOUT = 30000
const DATA_REFRESH_INTERVAL = 3600000
const NODE_DATA_REFRESH_INTERVAL = 3600000

const SWEEPS_BANNER = true
const SWEEPS_STATUS_POLL = 600000

const ROOM_ID_TO_ROOM_NAME = "CLPORT|Concierge Lounge\nCLSTBD|Concierge Lounge";
const COMMON_ROOM_ID_REGEX = '^(CLSTBD|CLPORT|CBPORT(?:AFT|FWD)?|CBSTBD(?:AFT|FWD)?|PAN(?:PORT|STBD)(?:08|09|10|11|12|14|15|16|17)|SANC(?:MAIN|PORT|STBD)18|SL(?:PORT|STBD)(?:15|16))$';
const SANCTUARY_CATEGORIES = 'S0,S2,S4,S9,M1,M2,D0';

module.exports = {
  OAUTH_USER,
  OAUTH_PASSWORD,
  MQTT_USER,
  MQTT_PASSWORD,

  SESSION_TIMEOUT,
  MEDALLION_SESSION_TIMEOUT,
  MEDALLION_AUTHENTICATION_TIMEOUT,

  SHOW_GUEST_NAMES_ON_LOCK_SCREEN,

  TRANSLATIONS_FILE_PATH,
  TRANSLATIONS_LANGUAGE,

  LOG_DIR,
  LOG_FONT_SIZE,
  LOG_BUFFER_SIZE,
  DEFAULT_LOG_LEVEL,
  DEFAULT_LOG_RETENTION,

  NETWORK_ERROR_RETRY_COUNT,
  NETWORK_ERROR_RETRY_INTERVAL,

  DATA_REFRESH_INTERVAL,
  NODE_DATA_REFRESH_INTERVAL,
  REQUEST_TIMEOUT,

  SWEEPS_BANNER,
  SWEEPS_STATUS_POLL,

  MESSAGE_EVENT_TYPE: 'message',
  ACCESS_EVENT_TYPE: 'device_access_event',
  AUTH_EVENT_TYPE: 'device_authentication_started_event',
  CREDENTIAL_ADD_EVENT: 'credential_add_event',
  CREDENTIAL_REMOVE_EVENT: 'credential_remove_event',
  CREDENTIAL_REMOVE_ALL_EVENT: 'credential_clear_all_event',
  SESSION_STARTED: 'session_started',
  MEDALLION_DETECTION_CHANGED: 'ble_threshold_change_event',
  MEDALLION_NEAR_EVENT: 'medallion_near_event',

  AUTH: 'AUTH',
  GRANTED: 'GRANTED',
  DENIED: 'DENIED',
  ACCESS_GRANTED: true,
  ACCESS_DENIED: false,
  MEDALLION_ENTER: '1',
  MEDALLION_LEAVE: '0',

  MEDALLION_DEVICE: 'BLE',
  RFID_CARD_DEVICE: 'RFID',
  MEDALLION_LOCATION: 'medallion_location',

  MAX_USER_COUNT: 4,
  MAX_CELEBRATION_DISPLAY_COUNT: 2,

  IPC_EVENT_NAMES: 'event',

  DONT_RETRY_ON_ERROR_CODES: [404],
  UNKNOWN_DEVICE_ID: 'UNKNOWN_DEVICE_ID',
  DEFAULT_LOYALTY_LEVEL: 'Blue',

  GUEST_CHECKED_IN: 'activestay', // used to be 'checkedin' aka 'CheckedIn'. opposite of this is 'EndedStay' now as per @Miles Clark

  NEXT_POLLING_MIN_INTERVAL: 1000,
  NEXT_POLLING_VARIATION: 0.15,

  SWEEPS_ENROLL_PAGES,
  SWEEPS_PLAY_STATES,
  SWEEPS_ERRORS,
  SWEEPS_RESPONSE_VALUES,
  SWEEPS_SERVICE_TOKEN: '2755c9af-ef7c-4055-9405-1555ff23fb23',
  SWEEPS_INFO_MODAL_TYPES,
  SWEEPS_MODAL_CLOSE_DELAY: 16000,
  
  ROOM_ID,
  ROOM_ID_TO_ROOM_NAME,
  COMMON_ROOM_ID_REGEX,
  SANCTUARY_CATEGORIES,

  OPTION_DEFINITIONS: [
    // ─── REQUIRED FLAGS ─────────────────────────────────────────────────────
    {
      name: 'gxiEnv',
      type: String,
      description: 'GXI environment (e.g. xs, dev, qa, prod). Faster way to define/deploy service URLs (if not service URL is not present.)',
    },
    {
      name: 'propertyCode',
      type: String,
      description: 'Takes a value that is the combination of brand code + ship name. (Example: --propertyCode=PC-GP) (default: if gxiEnv is xs/x2, PC-GP, else PC-${gxiEnv.toUpperCase()})',
    },
    // todo: screenWidth / screenHeight auto via uname -a
    {
      name: 'screenWidth',
      type: Number,
      description: 'Renderer width in pixels (600 arm64, 800 armv7l, default: screen.getPrimaryDisplay().workAreaSize.width)',
    },
    {
      name: 'screenHeight',
      type: Number,
      description: 'Renderer height in pixels (1024 arm64, 1280 armv7l, default: screen.getPrimaryDisplay().workAreaSize.height)',
    },
    {
      name: 'roomIdPath',
      type: String,
      // note: this is processed in run-ui.sh
      description: `(OPTIONAL) Path to text file that contains the roomId; overrides --roomId (default: ${ROOM_ID_PATH}) parsed in run-ui.sh and sets roomId`,
    },

    // ─── OPTIONAL FLAGS (everything below gets the prefix) ──────────────────
    // Service / host URLs
    { name: 'xicmsHost', type: String, default: "(OPTIONAL) https://xicms-exm-svc.ocean.com", description: '(OPTIONAL) URL for the XICMS environment.' },
    { name: 'iamHost',   type: String, description: '(OPTIONAL) URL for the IAM service.' },
    { name: 'xosHost',   type: String, description: '(OPTIONAL) URL for the XOS service.' },
    { name: 'xiApiHost', type: String, description: '(OPTIONAL) URL for the xi-api-gateway service.' },
    { name: 'sweepsHost',type: String, description: '(OPTIONAL) URL for the Sweepstakes API.' },
    { name: 'mqttHost',  type: String, description: '(OPTIONAL) URL of the MQTT broker.' },
    { name: 'lxAppsHost',type: String, description: '(OPTIONAL) URL of the LX Apps service.' },

    // Credentials
    { name: 'oauthUser',    type: String, description: '(OPTIONAL) OpenAM client credentials user (default user baked in)' },
    { name: 'oauthPassword',type: String, description: '(OPTIONAL) OpenAM client credentials password (default password baked in)' },
    { name: 'accessToken', type: String, description: '(OPTIONAL) Existing bearer access token; skips OAuth credential exchange' },
    { name: 'mqttUser',     type: String, description: '(OPTIONAL) Username for MQTT broker (default user baked in)' },
    { name: 'mqttPassword', type: String, description: '(OPTIONAL) Password for MQTT broker' },

    // Identifiers & timing
    { name: 'roomId',       type: String, description: `(REQUIRED) Alphanumeric cabin/room number (e.g. C407). Overridden by --roomIdPath. (default: ${ROOM_ID})` },
    { name: 'cabinVersion', type: String, description: '(OPTIONAL) (DEPRECIATED, UNUSED) Version of the cabinVersion used in legacy DND requests' },
    { name: 'roomName',     type: String, description: '(OPTIONAL) Optional display name that replaces roomId in the UI' },
    { name: 'roomIdToRoomName', type: String, description: `(OPTIONAL) Optional roomId|roomName newline-separated mapping for suites.txt override (you can use <br /> to make multiline suite names) (default: ${ROOM_ID_TO_ROOM_NAME})` },
    { name: 'sessionTimeout',               type: Number, description: `(OPTIONAL) Milliseconds a session remains active after RFID access (default: ${SESSION_TIMEOUT})` },
    { name: 'medallionSessionTimeout',      type: Number, description: `(OPTIONAL) Milliseconds a session remains active after Medallion access (default: ${MEDALLION_SESSION_TIMEOUT})` },
    { name: 'medallionAuthenticationTimeout', type: Number, description: `(OPTIONAL) Max milliseconds to wait after auth started before returning to lock‑screen (default: ${MEDALLION_AUTHENTICATION_TIMEOUT})` },
    { name: 'deviceId',     type: String,  description: '(OPTIONAL) Unique device identifier (MAC or arbitrary, default generated: `DoorP.${propertyCode}.${roomId}.${getMAC()}`)' },

    // Lock‑screen controls
    { name: 'showGuestNamesOnLockScreen', type: Number, description: `(OPTIONAL) 0: hide guest names on the lock screen, 1: show guest names on the lock screen (default: ${SHOW_GUEST_NAMES_ON_LOCK_SCREEN})` },
    { name: 'showLastName',               type: Boolean, description: '(OPTIONAL) Show last name on lock screen (default false, shows only last initial)' },
    { name: 'hideDndControls',            type: Boolean, description: '(OPTIONAL) Hide Do‑Not‑Disturb button' },
    { name: 'hideHousekeepingControls',   type: Boolean, description: '(OPTIONAL) Hide Room‑Service button' },
    { name: 'commonRoomIdRegex',        type: String, description: `(OPTIONAL) Room name regex to match for common doors, which hideDndControls, hideHousekeepingControls, and (todo) no need to fetch cabindescription on updateLocalDND*. (default: ${COMMON_ROOM_ID_REGEX})` },
    { name: 'adaCabin',                   type: Boolean, description: '(OPTIONAL) ADA cabin (Medallion reader above screen) (ui flip)' },
    { name: 'adaCabinButton',             type: Boolean, description: '(OPTIONAL) ADA cabin has push‑to‑open button (verbiage change)' },
    { name: 'enableAdaCabinWheelchairAccessible', type: Boolean, description: '(OPTIONAL) Enable setting adaCabin from wheelchair‑accessible flag from /cabindescription (ui flip based on cabindescription)' },
    { name: 'disableAdaCabinButtonWheelchairAccessible', type: Boolean, description: '(OPTIONAL) Disable setting adaCabinButton from wheelchair‑accessible flag from /cabindescription (verbiage based on cabindescription)' },
    { name: 'maxUserCount',               type: Number, defaultValue: this.MAX_USER_COUNT, description: '(OPTIONAL) Max users displayed in guest list'},
    { name: 'disableOccupancyDisplay',    type: Boolean, description: '(OPTIONAL) Disable the medallion transparency when guest is in room'},
    { name: 'enableSecurityPhotoDisplay',    type: Boolean, description: '(OPTIONAL) Enables the security photo display instead'},

    // Translations / theming
    { name: 'translationsFilePath', type: String, description: `(OPTIONAL) Path to JSON translations file (default: ${TRANSLATIONS_FILE_PATH})` },
    { name: 'translationsLanguage', type: String, description: `(OPTIONAL) ISO‑639‑1 language code for default UI language (default: ${TRANSLATIONS_LANGUAGE})` },
    { name: 'forceOfflineVerbiage', type: Boolean, description: '(OPTIONAL) Use offline‑translations.json even when online' },
    { name: 'themeKey',             type: String, description: '(OPTIONAL) Custom theme key for per‑panel theming' },
    { name: 'disableBackgroundVideo', type: Boolean, description: '(OPTIONAL) Disable background video playback' },
    { name: 'disableLogoVideo',       type: Boolean, description: '(OPTIONAL) Disable looping logo animation video' },
    { name: 'sanctuaryCategories',    type: String, description: `(OPTIONAL) Comma‑separated Sanctuary categories allowed. (default: ${SANCTUARY_CATEGORIES})` },
    { name: 'enableAlpha',            type: Boolean, description: '(OPTIONAL) Enable alpha transparency effects' },

    // Logging
    { name: 'logDir',           type: String,  description: `(OPTIONAL) Directory where log files are written (default: ${LOG_DIR}) (not available via XICMS manifest)` },
    { name: 'consoleLogLevel',  type: String,  description: `(OPTIONAL) Console log level (debug|info|warn|error|fatal) (default: ${DEFAULT_LOG_LEVEL}) (not available via XICMS manifest)` },
    { name: 'fileLogLevel',     type: String,  description: `(OPTIONAL) File log level (debug|info|warn|error|fatal) (default: ${DEFAULT_LOG_LEVEL}) (not available via XICMS manifest)` },
    { name: 'elkLogLevel',      type: String,  description: `(OPTIONAL) ELK log level (debug|info|warn|error|fatal) (default: ${DEFAULT_LOG_LEVEL})` },
    { name: 'logRetentionHours',type: Number,  description: `(OPTIONAL) Delete log files older than N hours (default: ${DEFAULT_LOG_RETENTION})` },
    { name: 'logFontSize',      type: Number,  description: `(OPTIONAL) Font size for on‑screen logging (default: ${LOG_FONT_SIZE})` },
    { name: 'logBufferSize',    type: Number,  description: `(OPTIONAL) Number of log lines kept in on‑screen buffer (default: ${LOG_BUFFER_SIZE}) (not available via XICMS manifest)` },
    { name: 'showOnScreenLogging', type: Boolean, description: '(OPTIONAL) Show log on screen. Touch pattern to enable/disable on screen logs' },
    { name: 'logMouseEvents',   type: Boolean, description: '(OPTIONAL) Log mouse/touch events (debugging ghost touches)' },
    { name: 'showMqttLogging',  type: Boolean, description: '(OPTIONAL) Show MQTT messages in the log' },
    { name: 'showMemoryLogging',type: Boolean, description: '(OPTIONAL) Show memory usage in the log (not available via XICMS manifest) (browser window launch requires nodeIntegration: true)' },
    { name: 'testClickstream',  type: Boolean, description: '(OPTIONAL) Send a test message to clickstream on launch' },

    // Mode / timing
    { name: 'offlineMode',            type: Boolean, description: '(OPTIONAL) Run with no network calls (offline mode) (not available via XICMS manifest)' },
    { name: 'forceMockData',          type: Boolean, description: '(OPTIONAL) Render Online UI but use hard‑coded mock data' },
    { name: 'networkErrorRetryCount', type: Number,  description: `(OPTIONAL) (DEPRECIATED, UNUSED) Number of network retries (default: ${NETWORK_ERROR_RETRY_COUNT})` },
    { name: 'networkErrorRetryInterval', type: Number, description: `(OPTIONAL) (DEPRECIATED, UNUSED) Base ms between exponential‑backoff retries (default: ${NETWORK_ERROR_RETRY_INTERVAL})` },
    { name: 'dataRefreshInterval',    type: Number,  description: `(OPTIONAL) Milliseconds between XICMS/XOS refreshes (default: ${DATA_REFRESH_INTERVAL})` },
    { name: 'nodeDataRefreshInterval',type: Number,  description: `(OPTIONAL) Milliseconds between local Node‑only data refreshes (default: ${NODE_DATA_REFRESH_INTERVAL})` },
    { name: 'requestTimeout',         type: Number,  description: `(OPTIONAL) Milliseconds before a network request times out (default: ${REQUEST_TIMEOUT})` },

    // Sweepstakes
    { name: 'enableSweeps',           type: Boolean, description: '(OPTIONAL) Enable sweepstakes logic (false by default since pp/sweeps is being phased out)'},
    { name: 'sweepsBanner',           type: Boolean, description: `(OPTIONAL) Hide/show sweepstakes banner on lock screen. Example: --showSweepsBanner=false (default: ${String(SWEEPS_BANNER)})` },
    { name: 'sweepsStatusPoll',       type: Number,  description: `(OPTIONAL) Milliseconds between polling sweepstakes status (default: ${SWEEPS_STATUS_POLL})` },
    { name: 'showSweepsEnroll',       type: Boolean, description: '(OPTIONAL) Show button for manual Princess Prizes enrollment' },
    { name: 'showSweepsMessaging',    type: Boolean, description: '(OPTIONAL) Show sweepstakes messaging on lock screen' },

    // Run-xicms startup client
    { name: 'runXicmsStartupClient', type: Boolean, description: '(OPTIONAL) (DEPRECIATED) Used to run a program xicms-startup-client that would register the panel hardware with XICMS (unused afaik)' },
    { name: 'xicmsStartupClientForceMock', type: Boolean, description: '(OPTIONAL) (DEPRECIATED) Passed to xicms-startup-client to force mock data' },

    // Network interface / device
    { name: 'defaultNetworkInterface', type: String, description: '(OPTIONAL) Used to get MAC address of device for deviceId' },
    { name: 'lok8ServerSocketOn',      type: Boolean, description: '(OPTIONAL) (DEPRECIATED, UNUSED) Used to send IPC messages about medallion location' },
    { name: 'audioEnabled',            type: Boolean, description: '(OPTIONAL) Enable audio playback on supported panels' },

    // Utilities / UI
    { name: 'version',         type: Boolean, description: '(OPTIONAL) Print the app version number and exit (not available via XICMS manifest)' },
    { name: 'windowed',        type: Boolean, description: '(OPTIONAL) Show the app as a window instead of full screen' },
    { name: 'devTools',        type: Boolean, description: '(OPTIONAL) Show electron developer tools on open' },
    { name: 'showAllUsers',    type: Boolean, description: '(OPTIONAL) Show all users in the cabin, not just ActiveStay' },
    { name: 'enableRendererWatchdog', type: Boolean, description: '(OPTIONAL) Enable watchdog that restarts process if renderer is unresponsive' },
    { name: 'showVideoFPS',    type: Boolean, description: '(OPTIONAL) Draw video overlay with FPS counter' },

    // Miscellaneous
    { name: 'disableMqttCabinRestrictionStatus', type: Boolean, description: '(OPTIONAL) If true, disable using MQTT cabin restriction status for room status' },
    { name: 'enableCabinDescriptionOnMqttEvent', type: Boolean, description: '(OPTIONAL) If true, use /cabindescription refresh on MQTT event for room status' },
    { name: 'disableFonts',   type: Boolean, description: '(OPTIONAL) Disable loading custom theme fonts' },
  ],
  LOG_LEVELS,
  PICTURE_SIZES,
  AUTHENTICATION_STAGES,
  CELEBRATION_ORIGINS,
}

/**
 * Generate a Markdown table of all CLI / run‑ui.conf flags.
 * Columns: | Flag | Type | Default | Description |
 *
 * Run with:  node app/lib/constants.js --gen-docs
 */
function generateDocs () {
  console.log('| Flag | Type | Default | Description |');
  console.log('|------|------|---------|-------------|');

  module.exports.OPTION_DEFINITIONS.forEach((opt) => {
    if (!opt.name) return;                    // skip placeholders

    const type =
      opt.type === Boolean ? 'bool' :
      opt.type === Number  ? 'number' :
      'string';

    const def  = opt.defaultValue !== undefined ? `\`${String(opt.defaultValue).replace(/\n/, '\\n')}\`` : '';
    const desc = opt.description
      ? opt.description.replace(/\|/g, '\\|').replace(/\n/g, ' ')
      : '';

    console.log(`| \`--${opt.name}\` | ${type} | ${def} | ${desc} |`);
  });
}

// Allow: node constants.js --gen-docs
if (require.main === module && process.argv.includes('--gen-docs')) {
  generateDocs();
}
