# xiAccessPanel UI Application
This repo contains the entirety of the xiAccessPanel/Doorpanel UI application

## Dependencies
There are no external dependencies when running in `Offline` mode (see below).

When in `Online` mode (see also below) these are the external Docker Swarm components required by the door panel UI:
* OpenAM
* xiOrchestrate
* xiCMS
* xiAPIGateway

Additionally there is a dependency on RabbitMQ (i.e. inroomrmqproxy.gp.ocean.com)

## Installing a new build

1. Unzip tar file by running the following command:
  `tar -xzf <filename>`

2. This will create a folder named "build", run the following command to get into that folder:
  `cd build`

3. If this is the first time setting up a door panel, you need to install dependences, run the following commands, otherwise if just implementing a new build, skip to step 4:
  ```
  sudo chmod 755 deviceSetup
  sudo chmod 755 orientation
  ./deviceSetup
  ./orientation
  ```

4. Change permissions for script **run-ui.sh** and main applications:
  ```
  chmod 755 run-ui.sh
  chmod 755 xicms-startup/xicms-startup-client
  chmod 755 ocean-door-panel-linux-armv7l/ocean-door-panel
  # or use this for arm64
  chmod 755 ocean-door-panel-linux-arm64/ocean-door-panel
  ```

5. Check **run-ui.conf** file and make sure to adjust the arguments needed.

6. Once step 3 is complete and all dependencies have installed, run the following commands to get the door panel application running:
  `./run-ui.sh`

## Using `run-ui.sh`

Door panel is now ready for the application and it can be invoked using the following format. An example command with actual values is listed below: `./detectMedallion`

In a separate terminal window:
`./run-ui.sh`

## Online Mode

This is the default and recommended mode of operation, which calls services listed here: https://carnival.atlassian.net/wiki/spaces/MGLN/pages/150460716/Ocean+Compass+Launch. To invoke just the door UI application, run:
  `./detectMedallion`

  In a separate terminal window:
  `./run-ui.sh`

Make sure to change the configuration file - `run-ui.conf` and adjust the arguments needed.

For debugging purposes the script will print the arguments used to run the application.

## Offline Mode

Offline mode does not make any remote service calls, and has a simplified guest experience. This is intended for debugging purposes to test the socket for medallion events, or in cases where Ocean Services are not available.

Offline mode:
  Change the value for `offlineMode` to `true` on `run-ui.conf` and execute command: `./run-ui.sh`

  This command will invoke the offline mode that accepts rfids and medallions:
  `./ocean-door-panel -- --offlineMode --roomId=C407`

  To override translations in offline mode use translationsFilePath flag:
  `./ocean-door-panel -- --offlineMode --translationsFilePath=/opt/panel-ui/translations.json`

# XICMS Startup client
By default `run-ui.sh` will try to run the `xicms-startup-client-linux-armv7l` or `xicms-startup-client-linux-arm64` app;
To prevent this, change the value for the `runXicmsStartupClient` argument to `false` on the configuration file.

## Mock Mode

Mock mode renders the UI of Online mode, but instead of fetching data from Ocean Services, it uses hardcoded data. Note: this mode is for debugging and demonstration purposes only. Do not run this mode in a production environment. To enable it, run the same command as Online Mode, but add the --forceMockData flag.

Example Command:
  `./detectMedallion`

  In a separate terminal window:
  `./ocean-door-panel -- --propertyCode=PC-GP --roomId=C407 --cabinVersion=4 --xosHost=https://xiorchestrate-xos-svc-devint.gxicloud.com:8443/xos --xicmsHost=https://xicms-exm-svc-devint.gxicloud.com:8443 --iamHost=https://am.iam-devint.gxicloud.com --sessionTimeout=5000 --deviceId=f4:5c:89:90:0c:11 -dataRefreshInterval=3600000 --forceMockData`


## run-ui.conf & CLI flags
  A detailed description of how all of the injected arguments or run-ui.conf flags pertain to the application:

[See FLAGS.md](./FLAGS.md)

Example: `./ocean-door-panel -- [other args] --logDir=/home/root/logs/door-panel --consoleLogLevel=error --fileLogLevel=debug --logRetentionHours=48 --showOnScreenLogging --logFontSize=25 --logBufferSize=200`

## Running it locally using Microsof's VS Code IDE
While there are multiple IDE's available we wanted to add instructions to easily run the `panl-ui` app in one of the most used IDEs available. See the contents of the `<workingDir>/.vscode/launch.json` file:
```
{
    // Use IntelliSense to learn about possible attributes.
    // Hover to view descriptions of existing attributes.
    // For more information, visit: https://go.microsoft.com/fwlink/?linkid=830387
    "version": "0.2.0",
    "configurations": [
         {
            "name": "Launch Electron",
            "type": "node",
            "trace": "verbose",
            "protocol": "inspector",
            "request": "launch",
            "program": "${workspaceRoot}/app/main.js",
            "stopOnEntry": false,
            "args": ["--", "--propertyCode=PC-GP", 
                     "--roomIdPath=~/<workingDir>/doorname.txt", "--roomId=C405", "--roomName=", "--roomIdToRoomName=", "--cabinVersion=4",
                     "--xosHost=https://xiorchestrate-xos-svc.xis.ocean.com/xos", 
                     "--xicmsHost=https://xicms-exm-svc.xis.ocean.com:8443",
                     "--iamHost=https://am-iam.xis.ocean.com", "--sessionTimeout=5000", 
                     "--deviceId=123987334653", "--dataRefreshInterval=10000", "--logDir=/<workingDir>/log",
                     "--consoleLogLevel=debug", "--fileLogLevel=debug", "--logRetentionHours=48",
                     "--mqttHost=mqtt://localhost", "--mqttUser=guest", "--mqttPassword=guest",
                     "--screenHeight=1280", "--screenWidth=800", "--logFontSize=15", "--logBufferSize=200",
                     "--medallionSessionTimeout=30000", "--networkErrorRetryCount=5", 
                     "--networkErrorRetryInterval=1000", "--xiApiHost=https://xi-api-gateway.xis.ocean.com:8443",
                     "--medallionAuthenticationTimeout=20000", "--translationsFilePath=<workingDir>/guest-compass-door/scripts/offline-translations.json",
                     "--requestTimeout=10000", "--devTools", "--proxy-server=localhost:5555"
                     ],
            "cwd": "${workspaceRoot}",
            "preLaunchTask": "build",
            "runtimeExecutable": "${workspaceRoot}/node_modules/.bin/electron",          
            "runtimeArgs": [
                "."
            ],
            "env": {
                "NODE_ENV": "development"
            },
            "console": "internalConsole",
            "sourceMaps": true,
            "outFiles": [
                "${workspaceFolder}/app/dist"
            ]
        }
    ]
}
```

**Notes**
* An empty file can be created for the `roomIdPath` setting.
* `logDir` needs to point to a valid directory as that is the location where runtime logs will be written to. Most debugging is done via the log files.

A second file is also needed to facilitate _build_ and _clean-up_ tasks: `<workingDir>/.vscode/tasks.json`:
```
{
    // See https://go.microsoft.com/fwlink/?LinkId=733558
    // for the documentation about the tasks.json format
    "version": "2.0.0",
    "tasks": [
         {
            "type": "npm",
            "label": "clean-up",
            "script": "clean-up",
            "problemMatcher": []
        },
        {
            "type": "npm",
            "label": "build",
            "script": "build",
            "problemMatcher": []
        },
        {}
    ]
}
```

Tasks defined here can be referenced in the `preLaunchTask` setting inside `launch.json`.

## How to Simulate Medallion BLE Events
The `<workingDir>/scripts/event.js` allows pushing events to the application like _device_authentication_started_event_ or _device_access_event_. Open up the file, scroll down to the `switch` statement to see all different events that can be pushed. Change the `major` and `minor` variables according to the exact medallion you want to define as the source of the events then simply follow this 2-step process: 
```
cd scripts
node event.js auth
```

## How to Produce a Manual Build
Here we describe how to quickly produce a deployment artifact that can be deployed using the manual procedure:

* Edit the `run-ui.conf` with the proper configuration you want to emulate
* Make sure `runXicmsStartupClient=false`
* `npm run pre-package-old`
* `npm run package 0.0.1.local`

The resulting file will be created in the `pkg` directory and can be sent to the Door Panel team.

## Known Issues
- If there is any issue with touch or orientation, just try restarting the device and running the ./orientation script again.

##  Manual Build 
npm run pre-package-old && npm run package
and copy in xicms startup client

# HELPFUL tar command reminders
UNTARRING
tar -xvf public_html-14-09-12.tar
TARRING
- tar -cvzf MyImages-14-09-12.tgz /home/MyImages
- tar -cvzf panel-ui.tar.gz build

## Manual Deployment
1.) SSH into the panel. Wiggle Fingers for IP
2.) Paste this command to set the filesystem to RW: mount -o remount,rw /dev/mmcblk0p1 /
3.) systemctl stop panel-ui
4.) SCP the new build to /opt/ on the panel.
5.) Delete the existing /opt/panel-ui/ folder.
6.) Extract the file you copied to /opt/. It will by default be called "build". 
7.) Rename this to panel-ui after extracting.
8.) cd /opt/upgrade_goworld
9.) ./do-local-upgrade.sh
10.) systemctl start panel-ui

## ccongdon deployment

- SCP door panel build tar.gz to jumpbox server at /var/dp-upgrades/upgrade_ui_recent/binaries
*** `scp -p panel-ui.tar.gz dpadmin@10.127.193.99:/var/dp-upgrades/upgrade_ui_recent/binaries/`
*** May need to delete existing panel-ui.tar.gz in this location first, or overwrite
- `cd ~/doorpanels` on jumpbox server
- Execute the following commands: `echo 10.24.102.12 | upload_andrun1.sh - upgrade_ui_recent/`
*** echo 10.24.102.12 is the IP of the door panel you are targeting

cd ~/doorpanels/

## Command to run the app locally from commandline
npm run start -- --devTools --propertyCode PC-GP --roomId C425 --cabinVersion 9 --iamHost https://am-iam.xs.ocean.com --xosHost https://xiorchestrate-xos-svc.xs.ocean.com:8443/xos --xicmsHost https://remote-xicms-exm-svc.xs.ocean.com --mqttHost mqtt://inroomrmqproxy.xs.ocean.com --mqttUser admin --mqttPassword Tr1d3nt

## Command to run the app locally from commandline using the `mock-services` helper app
npm run start -- --propertyCode PC-GP --roomId A101 --iamHost http://localhost:8888 --xosHost http://localhost:8888/xos --xicmsHost http://localhost:8888 --xiApiHost http://localhost:8888 --sweepsHost https://oc-sandbox.playocean.org --sweepsBanner --devTools --logDir /Users/dave/Desktop/panel-ui-logs --consoleLogLevel debug --fileLogLevel debug --elkLogLevel debug

# --showOnScreenLogging

## Tips
-be sure to npm install using the same node version specified in the .vscode/launch.json if using the VSCode debugger
-doorpanel ui source code has been seen to be compatible with node versions 12/10/8, however node versions 10.21.0 and above are recommended.

## ELK (Elastic Search/Kibana)
-to report messages/errors to ELK use the elkReporter located in `app/lib/loggerHelper.js`
View messages reported to ELK here: https://elk01.prod.ocean.com/s/application-logs/app/kibana#/discover 

## Automated Build Jenkin Job
Should be found here: https://jenkins.tools.ocean.com/view/Pipelines/job/Pipeline-guest-compass-door/job/guest-compass-door-dev/

## Using Logging
-console.log, console.error, etc. can be used to show log statements in the Chrome debugger
-the logger object located in `app/lib/logger.js` can be used to display logs on the physical doorpanel device

## Close up BLE processing
There is a separate app (source located at `panel-log-stream`) that can be used to report close up BLE reads to `panel-ui`.
This is used during the sweepstakes enrollment process as a supplement to NFC reads, which are not always reliable.

The `panel-log-stream` app runs as a separate process on the door panel, feeding IPC messages to the `panel-ui`. There are
no configuration changes required to `panel-ui` in order for it to receive messages from the `panel-log-stream` app. If the `panel-log-stream` is running, it will automatically connect to `panel-ui` and send it IPC messages when the user places
their medallion near the door panel.

# Sample mqtt event
mqtt pub -t 'GuestCabinRestrictions.B751.PC-CB' -h inroomrmqproxy.cb.ocean.com -u 'admin' -P 'Tr1d3nt' -m '{
  "restrictionName" : "ServiceNow",
  "_operation" : "created",
  "propertyCode" : "PC-CB",
  "cabinNumber" : "B751",
  "cabinVersion" : "9"
}'
