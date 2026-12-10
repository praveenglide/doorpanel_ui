#!/bin/bash
workspace=$(cd `dirname $0` && pwd)
config="$workspace/run-ui.conf"
suitesPath="/var/opt/panel-ui/suites.txt"
arch_raw=$(uname -m)
arch=${arch_raw/aarch64/arm64} # aarch64 == arm64
roomIdPath="/var/opt/panel-ui/doorname.txt"
declare -a arguments

if [ ! -f $config ]; then
  echo "Error: Configuration file not found."
  exit 1
fi

source $config

# $arch == (arm64) new sun (renesas / weston) panels, (armv7l / x) old nytec panels
oceanDoorPanel="$workspace/ocean-door-panel-linux-$arch/ocean-door-panel"
xicmsStartupClient="$workspace/xicms-startup-client-linux-$arch/xicms-startup-client"

##
# Formats one argument name with value, Ex. for version it will return
# --version=false
##
function formatArgument () {
  argument=$1
  value=${!1}
  if [ "$value" != "false" ] && [ "$value" != "" ]; then
    echo "--$argument=$value"
  fi
}

##
# Formats all arguments to pass them down to oceanDoorPanel app.
##
function collectArguments () {
  arguments=()
  for argument in "$@"
  do
    value=${!argument}
    if [ "$value" != "false" ] && [ -n "$value" ]; then
      arguments+=("--$argument=$value")
    fi
  done
}

##
# Gets roomId from roomIdPath on config file. If file does not exists
# or is empty, use roomId value.
##
function getRoomIdFromFileOrDefaultRoomId () {
  roomInFile=""
  if [ -f $roomIdPath ]; then
    roomInFile="`cat $roomIdPath`"
  fi
  if [ -z $roomInFile ]; then
    roomInFile="$roomId"
  fi
  echo $roomInFile
}
##
# Searches for the roomId in $suitesPath and returns the roomName associated
# Returns empty if the file doesn't exist, if the file is empty or if the roomId is not found in that file
##
function getRoomNameFromFile () {
  if [ -z "$suitesPath" ]; then
    suiteName=""
  else
    suiteName=$(cat $suitesPath | grep $roomId | cut -d '|' -f 2)
    if [ -z "$suiteName" ]; then
      echo ""
    else
      echo $suiteName
    fi
  fi
}

##
# Attempts to get the MAC address for the specified network interface - $defaultNetworkInterface,
# if this fails, use the specified deviceId on config file.
##
function getMacAddressOrDefaultDeviceId () {
  # this handles new sun panels which occasionally dont have ifconfig installed
  if command -v ifconfig &> /dev/null; then
    mac="`ifconfig $defaultNetworkInterface | grep -o -E '([[:xdigit:]]{1,2}:){5}[[:xdigit:]]{1,2}'`"
  fi
  if [ -z $mac ]; then
    echo $deviceId
  else
    echo $mac
  fi
}

##
# Creates logs directory if it does not exists.
##
function createLogDirectory () {
  if [ ! -d "$logDir" ]; then
    echo "Creating log directory at: $logDir"
    mkdir -p "$logDir"
  fi
}

roomId="$(getRoomIdFromFileOrDefaultRoomId)"
roomName="$(getRoomNameFromFile)"
echo "Detected Room Name: $roomName"

deviceId="$(getMacAddressOrDefaultDeviceId)"
createLogDirectory

if [ -z $oceanDoorPanel ]; then
  echo "Error: Missing oceanDoorPanel in configuration file."
  exit 1
fi

if [ "$runXicmsStartupClient" == "true" ] && [ -z $xicmsStartupClient ]; then
  echo "Error: Missing xicmsStartupClient in configuration file."
  exit 1
fi

if [ -z $roomId ]; then
  echo "Error: Missing roomId in configuration file."
  exit 1
fi

if [ ! -f $oceanDoorPanel ]; then
  echo "Error: oceanDoorPanel app not found. ($oceanDoorPanel)"
  exit 1
fi

if [ "$runXicmsStartupClient" == "true" ] && [ ! -f $xicmsStartupClient ]; then
  echo "Error: xicmsStartupClient app not found."
  exit 1
fi

if [ "$xicmsStartupClientForceMock" == "false" ]; then
  xicmsStartupClientForceMock=""
fi

if [ "$runXicmsStartupClient" == "true" ]; then
  echo "Starting xicms startup client..."
  $xicmsStartupClient -- "device_id=$deviceId" "host=$iamHost" $xicmsStartupClientForceMock
fi

# todo: updating this is a bit tedious, eventually I want to just do
#arguments=$(getAllArguments $@)
# but we run into the same issue as before where run-ui.conf and run-ui.sh
# don't always seem to get updated during deploy, so we try to balance
# and ensure applications are backwards compatible with old run-ui.sh
# and run-ui.conf
# Old config: version - lok8ServerSocketOn
# New config: hideDndControls - disableFonts
# ADA: forceOfflineVerbiage - adaCabinButton
# Sanctuary: sanctuaryCategories
# Debug: logMouseEvents - enableCabinDescriptionOnMqttEvent
collectArguments \
  version \
  gxiEnv \
  propertyCode \
  roomId \
  roomName \
  roomIdToRoomName \
  cabinVersion \
  xosHost \
  xicmsHost \
  iamHost \
  sweepsHost \
  sweepsBanner \
  sweepsStatusPoll \
  sessionTimeout \
  medallionSessionTimeout \
  deviceId \
  dataRefreshInterval \
  offlineMode \
  forceMockData \
  screenHeight \
  screenWidth \
  windowed \
  logDir \
  consoleLogLevel \
  fileLogLevel \
  logRetentionHours \
  translationsFilePath \
  showOnScreenLogging \
  logFontSize \
  logBufferSize \
  elkLogLevel \
  networkErrorRetryCount \
  networkErrorRetryInterval \
  medallionAuthenticationTimeout \
  requestTimeout \
  mqttHost \
  mqttUser \
  mqttPassword \
  xiApiHost \
  showGuestNamesOnLockScreen \
  lok8ServerSocketOn \
  hideDndControls \
  hideHousekeepingControls \
  commonRoomIdRegex \
  translationsLanguage \
  showLastName \
  showSweepsMessaging \
  oauthUser \
  oauthPassword \
  accessToken \
  themeKey \
  disableBackgroundVideo \
  disableLogoVideo \
  enableAlpha \
  disableFonts \
  forceOfflineVerbiage \
  adaCabin \
  adaCabinButton \
  enableAdaCabinWheelchairAccessible \
  disableAdaCabinButtonWheelchairAccessible \
  sanctuaryCategories \
  logMouseEvents \
  showSweepsEnroll \
  showAllUsers \
  showMqttLogging \
  showMemoryLogging \
  disableMqttCabinRestrictionStatus \
  enableCabinDescriptionOnMqttEvent \
  audioEnabled \
  lxAppsHost \
  nodeDataRefreshInterval \
  enableRendererWatchdog \
  showVideoFPS \
  testClickstream \
  enableSecurityPhotoDisplay

printf -v _args_pretty '%q ' "${arguments[@]}"
echo "Starting Ocean Door Panel UI with arguments: ${_args_pretty}"

if [ "$arch" == "arm64" ]; then
  echo "Launching new sun wayland panel"
  # Check if the input string contains "--audioEnabled=true"
  # if [[ "$arguments" == *"--audioEnabled=true"* ]]; then
  #   echo "Starting PulseAudio..."
  #   pulseaudio --start 2>/dev/null || echo "PulseAudio is already running or failed to start."
  # else
  #   echo "Stopping PulseAudio..."
  #   pulseaudio --kill 2>/dev/null || echo "PulseAudio is not running or failed to stop."
  # fi
  # on wayland evaluation panels, trying to use a local copy of libEGL.so and libGLESv2.sso (?)
  # causes the window to not show up. we remove this manually so that the system uses the
  # versions in /usr/lib64 (which logs this messages:
  # NOTE: This GSX library has the time limitation by reason of an evaluation module.
  # ). on production panels, this shouldn't be a problem hopefully and you should
  # be able to remove the mv line without issue
  #$oceanDoorPanel --no-sandbox --enable-features=UseOzonePlatform --ozone-platform=wayland -- $arguments # old command
  # <ipitsyn>
  # Only v2 version of the renesas panels support GPU with electron 2 and libEGL/libGLESv2 moved to .bak
  # so we should probably restore this bit of code but since it's not working with v4 
  # hardware, we should probably just leave it commented out for now
  # https://gxicloud.slack.com/archives/C08N90ZT2RH/p1744763949160539
  # # Force /usr/lib64
  #   ## Enable /usr/lib64 usage (required for command #2 to work). Works with ozone. Neither libEGL.so or libEGL.so.bak seem to work from 17 (- 33?) if using xwayland, throwing error `Exiting GPU process due to errors during initialization` without much more detail.
        mv -f "$workspace/ocean-door-panel-linux-$arch/libEGL.so" "$workspace/ocean-door-panel-linux-$arch/libEGL.so.bak"
        mv -f "$workspace/ocean-door-panel-linux-$arch/libGLESv2.so" "$workspace/ocean-door-panel-linux-$arch/libGLESv2.so.bak"
  #   ## Disable /usr/lib64 usage (in case you want to use the electron bundled libraries, which doesn't seem to work imo from 17 - 33 if using ozone. If they are using xwayland (command #1), then you want to ensure the .so.bak are .so, otherwise you get a white screen and this error: `Failed to load GLES library: /opt/panel-ui/ocean-door-panel-linux-arm64/libGLESv2.so: /opt/panel-ui/ocean-door-panel-linux-arm64/libGLESv2.so: cannot open shared`, `Exiting GPU process due to errors during initialization``
  #     mv -f "$workspace/ocean-door-panel-linux-$arch/libEGL.so.bak" "$workspace/ocean-door-panel-linux-$arch/libEGL.so"
  #     mv -f "$workspace/ocean-door-panel-linux-$arch/libGLESv2.so.bak" "$workspace/ocean-door-panel-linux-$arch/libGLESv2.so"
  #LD_LIBRARY_PATH=$LD_LIBRARY_PATH:/usr/lib64 $oceanDoorPanel --no-sandbox --enable-features=UseOzonePlatform --ozone-platform=wayland -- $arguments # https://unix.stackexchange.com/a/22999/163169
  # </ipitsyn>
  # <Cody>
  # HOME/SSL_DIR because /root is not writable and chromium writes to the home folder for SSL/HTTPS and I think for caching
  # https://gxicloud.slack.com/archives/C02SF712PA5/p1726253726386959?thread_ts=1726250705.749599&cid=C02SF712PA5
  # I don't remember where I had to add SSL_DIR to, but iirc one of the newer panels was throwing errors about not being able to write to the temp dir for SSL_DIR
  # I think this just made the logs a bit quieter
  # todo: prepend 'exec' prepend command below? this is to ensure that the PID is handed off correctly so that journalctl/systemctl restart works? it was working at some point but I'm not sure how A) panel-ui is being launched and B) how to re-launch it at the moment, though this was before the IP for L105 got reset to 2.7.0 build
  exec env HOME=/tmp SSL_DIR=/tmp "$oceanDoorPanel" --enable-features=UseOzonePlatform --ozone-platform=wayland --no-sandbox -- "${arguments[@]}"
  # </Cody>
else
  echo "Launching old nytec panel"
  export DISPLAY=:0.0
  # as per @ipitsyn https://gxicloud.slack.com/archives/C07L3QE3VQE/p1726070900714999
  # there are at least 3 versions of the legacy door panel.
  # Some of them have native landscape display layout (Tianma), some portrait (GoWorld).
  # Thus, for ones with the landscape layout we need to rotate the display 90 degrees.
  # On some of the ships the display orientation is handled by the OS, so no rotation is required in run-ui.sh either.
  # So, when you push UI, your upgrade script needs to take care about current settings in run-ui.sh.
  # If you rotate the display by mistake where it doesn't have to be rotated, try to revert the changes and reboot the panel.
  if xinput set-prop 'ssd62xx' 'Coordinate Transformation Matrix' 0 -1 1 1 0 0 0 0 1; then
    # If the first command succeeds, run the second command
    xrandr -o left
  else
    # If the first command fails, print an error message
    echo "Failed to set Coordinate Transformation Matrix."
  fi
  xset s noblank
  xset s off
  xset -dpms
  unclutter -display :0.0 -idle 0.1 &

  exec env HOME=/tmp SSL_DIR=/tmp "$oceanDoorPanel" --no-sandbox -- "${arguments[@]}"
fi
