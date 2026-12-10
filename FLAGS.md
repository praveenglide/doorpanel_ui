| Flag | Type | Default | Description |
|------|------|---------|-------------|
| `--gxiEnv` | string |  | GXI environment (e.g. xs, dev, qa, prod). Faster way to define/deploy service URLs (if not service URL is not present.) |
| `--propertyCode` | string |  | Takes a value that is the combination of brand code + ship name. (Example: --propertyCode=PC-GP) (default: if gxiEnv is xs/x2, PC-GP, else PC-${gxiEnv.toUpperCase()}) |
| `--screenWidth` | number |  | Renderer width in pixels (600 arm64, 800 armv7l, default: screen.getPrimaryDisplay().workAreaSize.width) |
| `--screenHeight` | number |  | Renderer height in pixels (1024 arm64, 1280 armv7l, default: screen.getPrimaryDisplay().workAreaSize.height) |
| `--roomIdPath` | string |  | (OPTIONAL) Path to text file that contains the roomId; overrides --roomId (default: /opt/panel-ui/scripts/doorname.txt) parsed in run-ui.sh and sets roomId |
| `--xicmsHost` | string |  | (OPTIONAL) URL for the XICMS environment. |
| `--iamHost` | string |  | (OPTIONAL) URL for the IAM service. |
| `--xosHost` | string |  | (OPTIONAL) URL for the XOS service. |
| `--xiApiHost` | string |  | (OPTIONAL) URL for the xi-api-gateway service. |
| `--sweepsHost` | string |  | (OPTIONAL) URL for the Sweepstakes API. |
| `--mqttHost` | string |  | (OPTIONAL) URL of the MQTT broker. |
| `--lxAppsHost` | string |  | (OPTIONAL) URL of the LX Apps service. |
| `--oauthUser` | string |  | (OPTIONAL) OpenAM client credentials user (default user baked in) |
| `--oauthPassword` | string |  | (OPTIONAL) OpenAM client credentials password (default password baked in) |
| `--mqttUser` | string |  | (OPTIONAL) Username for MQTT broker (default user baked in) |
| `--mqttPassword` | string |  | (OPTIONAL) Password for MQTT broker |
| `--roomId` | string |  | (REQUIRED) Alphanumeric cabin/room number (e.g. C407). Overridden by --roomIdPath. (default: M420) |
| `--cabinVersion` | string |  | (OPTIONAL) (DEPRECIATED, UNUSED) Version of the cabinVersion used in legacy DND requests |
| `--roomName` | string |  | (OPTIONAL) Optional display name that replaces roomId in the UI |
| `--roomIdToRoomName` | string |  | (OPTIONAL) Optional roomId\|roomName newline-separated mapping for suites.txt override (you can use <br /> to make multiline suite names) (default: CLPORT\|Concierge Lounge CLSTBD\|Concierge Lounge) |
| `--sessionTimeout` | number |  | (OPTIONAL) Milliseconds a session remains active after RFID access (default: 5000) |
| `--medallionSessionTimeout` | number |  | (OPTIONAL) Milliseconds a session remains active after Medallion access (default: 12000) |
| `--medallionAuthenticationTimeout` | number |  | (OPTIONAL) Max milliseconds to wait after auth started before returning to lock‑screen (default: 20000) |
| `--deviceId` | string |  | (OPTIONAL) Unique device identifier (MAC or arbitrary, default generated: `DoorP.${propertyCode}.${roomId}.${getMAC()}`) |
| `--showGuestNamesOnLockScreen` | number |  | (OPTIONAL) 0: hide guest names on the lock screen, 1: show guest names on the lock screen (default: 1) |
| `--showLastName` | bool |  | (OPTIONAL) Show last name on lock screen (default false, shows only last initial) |
| `--hideDndControls` | bool |  | (OPTIONAL) Hide Do‑Not‑Disturb button |
| `--hideHousekeepingControls` | bool |  | (OPTIONAL) Hide Room‑Service button |
| `--commonRoomIdRegex` | string |  | (OPTIONAL) Room name regex to match for common doors, which hideDndControls, hideHousekeepingControls, and (todo) no need to fetch cabindescription on updateLocalDND*. (default: ^(CLSTBD\|CLPORT\|CBPORT(?:AFT\|FWD)?\|CBSTBD(?:AFT\|FWD)?\|PAN(?:PORT\|STBD)(?:08\|09\|10\|11\|12\|14\|15\|16\|17)\|SANC(?:MAIN\|PORT\|STBD)18\|SL(?:PORT\|STBD)(?:15\|16))$) |
| `--adaCabin` | bool |  | (OPTIONAL) ADA cabin (Medallion reader above screen) (ui flip) |
| `--adaCabinButton` | bool |  | (OPTIONAL) ADA cabin has push‑to‑open button (verbiage change) |
| `--enableAdaCabinWheelchairAccessible` | bool |  | (OPTIONAL) Disable setting adaCabin from wheelchair‑accessible flag from /cabindescription (ui flip based on cabindescription) |
| `--disableAdaCabinButtonWheelchairAccessible` | bool |  | (OPTIONAL) Disable setting adaCabinButton from wheelchair‑accessible flag from /cabindescription (verbiage based on cabindescription) |
| `--maxUserCount` | number |  | (OPTIONAL) Max users displayed in guest list |
| `--disableOccupancyDisplay` | bool |  | (OPTIONAL) Disable the name italics when guest is in room |
| `--enableSecurityPhotoDisplay` | bool |  | (OPTIONAL) Enables the security photo display instead |
| `--translationsFilePath` | string |  | (OPTIONAL) Path to JSON translations file (default: /opt/panel-ui/scripts/offline-translations.json) |
| `--translationsLanguage` | string |  | (OPTIONAL) ISO‑639‑1 language code for default UI language (default: en) |
| `--forceOfflineVerbiage` | bool |  | (OPTIONAL) Use offline‑translations.json even when online |
| `--themeKey` | string |  | (OPTIONAL) Custom theme key for per‑panel theming |
| `--disableBackgroundVideo` | bool |  | (OPTIONAL) Disable background video playback |
| `--disableLogoVideo` | bool |  | (OPTIONAL) Disable looping logo animation video |
| `--sanctuaryCategories` | string |  | (OPTIONAL) Comma‑separated Sanctuary categories allowed. (default: S0,S2,S4,S9,M1,M2,D0) |
| `--enableAlpha` | bool |  | (OPTIONAL) Enable alpha transparency effects |
| `--logDir` | string |  | (OPTIONAL) Directory where log files are written (default: /var/log/panel-ui) |
| `--consoleLogLevel` | string |  | (OPTIONAL) Console log level (debug\|info\|warn\|error\|fatal) (default: ERROR) |
| `--fileLogLevel` | string |  | (OPTIONAL) File log level (debug\|info\|warn\|error\|fatal) (default: ERROR) |
| `--elkLogLevel` | string |  | (OPTIONAL) ELK log level (debug\|info\|warn\|error\|fatal) (default: ERROR) |
| `--logRetentionHours` | number |  | (OPTIONAL) Delete log files older than N hours (default: 72) |
| `--logFontSize` | number |  | (OPTIONAL) Font size for on‑screen logging (default: 14) |
| `--logBufferSize` | number |  | (OPTIONAL) Number of log lines kept in on‑screen buffer (default: 100) |
| `--showOnScreenLogging` | bool |  | (OPTIONAL) Show log on screen. Touch pattern to enable/disable on screen logs |
| `--logMouseEvents` | bool |  | (OPTIONAL) Log mouse/touch events (debugging ghost touches) |
| `--showMqttLogging` | bool |  | (OPTIONAL) Show MQTT messages in the log |
| `--showMemoryLogging` | bool |  | (OPTIONAL) Show memory usage in the log |
| `--testClickstream` | bool |  | (OPTIONAL) Send a test message to clickstream on launch |
| `--offlineMode` | bool |  | (OPTIONAL) Run with no network calls (offline mode) |
| `--forceMockData` | bool |  | (OPTIONAL) Render Online UI but use hard‑coded mock data |
| `--networkErrorRetryCount` | number |  | (OPTIONAL) (DEPRECIATED, UNUSED) Number of network retries (default: 3) |
| `--networkErrorRetryInterval` | number |  | (OPTIONAL) (DEPRECIATED, UNUSED) Base ms between exponential‑backoff retries (default: 15000) |
| `--dataRefreshInterval` | number |  | (OPTIONAL) Milliseconds between XICMS/XOS refreshes (default: 3600000) |
| `--nodeDataRefreshInterval` | number |  | (OPTIONAL) Milliseconds between local Node‑only data refreshes (default: 3600000) |
| `--requestTimeout` | number |  | (OPTIONAL) Milliseconds before a network request times out (default: 30000) |
| `--enableSweeps` | bool |  | (OPTIONAL) Enable sweepstakes logic (false by default since pp/sweeps is being phased out) |
| `--sweepsBanner` | bool |  | (OPTIONAL) Hide/show sweepstakes banner on lock screen. Example: --showSweepsBanner=false (default: true) |
| `--sweepsStatusPoll` | number |  | (OPTIONAL) Milliseconds between polling sweepstakes status (default: 600000) |
| `--showSweepsEnroll` | bool |  | (OPTIONAL) Show button for manual Princess Prizes enrollment |
| `--showSweepsMessaging` | bool |  | (OPTIONAL) Show sweepstakes messaging on lock screen |
| `--runXicmsStartupClient` | bool |  | (OPTIONAL) (DEPRECIATED) Used to run a program xicms-startup-client that would register the panel hardware with XICMS (unused afaik) |
| `--xicmsStartupClientForceMock` | bool |  | (OPTIONAL) (DEPRECIATED) Passed to xicms-startup-client to force mock data |
| `--defaultNetworkInterface` | string |  | (OPTIONAL) Used to get MAC address of device for deviceId |
| `--lok8ServerSocketOn` | bool |  | (OPTIONAL) (DEPRECIATED, UNUSED) Used to send IPC messages about medallion location |
| `--audioEnabled` | bool |  | (OPTIONAL) Enable audio playback on supported panels |
| `--version` | bool |  | (OPTIONAL) Print the app version number and exit |
| `--windowed` | bool |  | (OPTIONAL) Show the app as a window instead of full screen |
| `--devTools` | bool |  | (OPTIONAL) Show electron developer tools on open |
| `--showAllUsers` | bool |  | (OPTIONAL) Show all users in the cabin, not just ActiveStay |
| `--enableRendererWatchdog` | bool |  | (OPTIONAL) Enable watchdog that restarts process if renderer is unresponsive |
| `--showVideoFPS` | bool |  | (OPTIONAL) Draw video overlay with FPS counter |
| `--disableMqttCabinRestrictionStatus` | bool |  | (OPTIONAL) If true, disable using MQTT cabin restriction status for room status |
| `--enableCabinDescriptionOnMqttEvent` | bool |  | (OPTIONAL) If true, use /cabindescription refresh on MQTT event for room status |
| `--disableFonts` | bool |  | (OPTIONAL) Disable loading custom theme fonts |
