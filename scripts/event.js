// This script emulates a message from a medallion or an rfid card. To use, go to scripts folder and run:
// "node socket.js EVENT_TYPE ACCESS_GRANTED DEVICE_ID"
// EVENT_TYPE = [ BLE | RFID ]
// ACCESS_GRANTED = [ 1 | 0 ]
// DEVICE_ID = [ 32 characters string for BLE | 8 characters string for RFID ]

let ipc = null;

try {
    // Attempt to import node-ipc package
    ipc = require('node-ipc');
} catch (e) {
    console.log('"node-ipc" not found, attempting to load app module.');
}

if ( !ipc ) {
    try {
        // node-ipc package is not installed globally, using built app node module.
        //ipc = require('../ocean-door-panel-linux-armv7l/resources/app/node_modules/node-ipc');
        ipc = require('../ocean-door-panel-linux-arm64/resources/app/node_modules/node-ipc');
    } catch (e) {
        if ( !ipc ) {
            console.log('Could not import "node-ipc", try running "npm i node-ipc".', e);
            process.exit(0);
        }
    }
}

const cmd = process.argv[2] || 'auth';

                                           // const convert = (dec) => '0x'+Number(dec).toString(16).padStart(4, '0')
const major = process.argv[3] || '0x00d5'; // '0x'+Number(144).toString(16).padStart(4, '0')
const minor = process.argv[4] || '0x68c8'; // '0x'+Number(5725).toString(16).padStart(4, '0')

const major2 = process.argv[3] || '0x00dd'; // '0x'+Number(144).toString(16).padStart(4, '0')
const minor2 = process.argv[4] || '0x2687'; // '0x'+Number(5725).toString(16).padStart(4, '0')

const major3 = process.argv[5] || '0x00dd';
const minor3 = process.argv[6] || '0x0e3a';

const major4 = process.argv[5] || '0x00dd';
const minor4 = process.argv[6] || '0x25a3';

// deviceId c93c1eb6-8555-11e4-b116-123b93f75cba-133-12520
// this is always the same basically, it's the medallion id without dashes
const id = 'c93c1eb6855511e4b116123b93f75cba';
const deviceType = 'BLE';
const baseObj = { deviceType, id, major, minor }
const baseObj2 = { deviceType, id, major: major2, minor: minor2 }
const baseObj3 = { deviceType, id, major: major3, minor: minor3 }
const baseObj4 = { deviceType, id, major: major4, minor: minor4 }

module.exports.baseObj = baseObj
module.exports.baseObj2 = baseObj2
module.exports.baseObj3 = baseObj3
module.exports.baseObj4 = baseObj4

if (require.main === module) {
ipc.config.id = 'client';
ipc.config.retry = 1500;
ipc.config.maxRetries = 5;

ipc.connectTo(
    'world',
    '/tmp/mysock',
    function () {
        ipc.of.world.on(
            'connect',
            function () {
                switch (cmd) {
                  // medallion
                  // auth: home/locked to auth
                  // (home = lockscreen.page)
                  // (auth = new-transition.page)
                  case 'auth': // a
                    ipc.of.world.emit(
                      'device_authentication_started_event', 
                      baseObj
                    );
                    break;
                  case 'auth2': // a
                    ipc.of.world.emit(
                      'device_authentication_started_event',
                      baseObj2,
                    );
                    break;
                  case 'auth3': // a
                    ipc.of.world.emit(
                      'device_authentication_started_event',
                      baseObj3,
                    );
                    break;
                  case 'auth4': // a
                    ipc.of.world.emit(
                      'device_authentication_started_event',
                      baseObj4,
                    );
                    break;
                  // success: home/auth/locked to unlocked
                  // (door open) (note: unlocked covers locked)
                  // (locked = medallion-detection-changed)
                  // (unlocked = npm )
                  case 'success': // b
                    ipc.of.world.emit('device_access_event', {
                      ...baseObj,
                      access: true,
                    });
                    break;
                  case 'success2': // b
                    ipc.of.world.emit('device_access_event', {
                      ...baseObj2,
                      access: true,
                    });
                    break;
                  case 'success3': // a
                    ipc.of.world.emit('device_access_event', {
                      ...baseObj3,
                      access: true,
                    });
                    break;
                  case 'success4': // a
                    ipc.of.world.emit('device_access_event', {
                      ...baseObj4,
                      access: true,
                    });
                    break;
                  // fail: home/auth/unlocked to denied
                  // (denied = access-denied.page)
                  case 'fail': // b1
                    ipc.of.world.emit('device_access_event', {
                      ...baseObj,
                      access: false,
                    });
                    break;
                  case 'fail2': // b1
                    ipc.of.world.emit('device_access_event', {
                      ...baseObj2,
                      access: false,
                    });
                    break;
                  case 'fail3': // b1
                    ipc.of.world.emit('device_access_event', {
                      ...baseObj3,
                      access: false,
                    });
                    break;
                  case 'fail4': // b1
                    ipc.of.world.emit('device_access_event', {
                      ...baseObj4,
                      access: false,
                    });
                    break;
                  // leave: auth/unlocked/denied page to home (locked doesn't go to home, this requires near)
                  case 'leave': //leave1 (medallion out of range i think) // b0
                    /*
                    ipc.of.world.emit('device_access_event', {
                      ...baseObj,
                      access: '0',
                    });
                    */
                    ipc.of.world.emit('message', `BLE-${id}-${major}-${minor}-0`);
                    break;
                  case 'leave2':
                    /*
                    ipc.of.world.emit('device_access_event', {
                      ...baseObj2,
                      access: '0',
                    });
                    */
                    ipc.of.world.emit('message', `BLE-${id}-${major2}-${minor2}-0`);
                    break;
                  case 'leave3': // a
                    /*
                    ipc.of.world.emit('device_access_event', {
                      ...baseObj3,
                      access: '0',
                    });
                    */
                    ipc.of.world.emit('message', `BLE-${id}-${major3}-${minor3}-0`);
                    break;
                  case 'leave4': // a
                    ipc.of.world.emit('device_access_event', {
                      ...baseObj4,
                      access: '0',
                    });
                    break;
                  case 'enter': //leave1 (medallion out of range i think) // b0
                    ipc.of.world.emit('device_access_event', {
                      ...baseObj,
                      access: '1',
                    });
                    break;
                  case 'enter2':
                    ipc.of.world.emit('device_access_event', {
                      ...baseObj2,
                      access: '1',
                    });
                    break;
                  case 'enter3': // a
                    ipc.of.world.emit('device_access_event', {
                      ...baseObj3,
                      access: '1',
                    });
                    break;
                  case 'enter4': // a
                    ipc.of.world.emit('device_access_event', {
                      ...baseObj4,
                      access: ':(',
                    });
                    break;
                  case 'leave3': // a
                    ipc.of.world.emit('device_access_event', {
                      ...baseObj3,
                      access: '0',
                    });
                    break;
                  case 'leave4': // a
                    ipc.of.world.emit('device_access_event', {
                      ...baseObj4,
                      access: '0',
                    });
                    break;
                  // far: home to locked (auth/unlocked/denied don't show locked, they are on top of lock)
                  // (locked = access-denied.page)
                  case 'far': // e // leave/lock event
                    ipc.of.world.emit('ble_threshold_change_event', {
                      deviceType,
                      maxThresholdActive: true,
                    });
                    break;
                  // near: locked to home (auth/unlock/denied don't show locked, they are on top of lock)
                  // (hides locked overlay, unlocked covers locked)
                  // (home = lockscreen.page)
                  case 'near': // e1
                    ipc.of.world.emit('ble_threshold_change_event', {
                      deviceType,
                      maxThresholdActive: false,
                    });
                    break;
                  // sweeps
                  case 'sweeps-enroll':
                    ipc.of.world.emit('medallion_near_event',
                      {
                        ...baseObj,
                        // sweeps uses uuid for some reason instead of id
                        uuid: id,
                      });
                    break;
                  case 'sweeps-leave': // success1 (door open) // b
                    ipc.of.world.emit('device_access_event', {
                      ...baseObj,
                      // this one uses id for some reason instead of uuid?
                      access: true,
                    });
                    break;
                  // rfid
                  case 'rfid-ok': // c
                    ipc.of.world.emit('device_access_event', {
                      deviceType: 'RFID',
                      id: '1bac8ec2',
                      major: '',
                      minor: '',
                      access: true,
                    });
                    break;
                  case 'rfid-bad': // d
                    ipc.of.world.emit('device_access_event', {
                      deviceType: 'RFID',
                      id: '1bac8ec2',
                      major: '',
                      minor: '',
                      access: false,
                      //access: '0',
                    });
                    break;
                  case 'rfid-ok2': // c
                    ipc.of.world.emit('device_access_event', {
                      deviceType: 'RFID',
                      id: 'abaa8ac2',
                      major: '',
                      minor: '',
                      access: true,
                    });
                    break;
                  case 'rfid-bad2': // d
                    ipc.of.world.emit('device_access_event', {
                      deviceType: 'RFID',
                      id: 'abaa8ac2',
                      major: '',
                      minor: '',
                      access: false,
                      //access: '0'
                    });
                    break;
                  case 'rfid-ok3': // c
                    ipc.of.world.emit('device_access_event', {
                      deviceType: 'RFID',
                      id: '',
                      major: '',
                      minor: '',
                      access: true,
                    });
                    break;
                  case 'rfid-bad3': // d
                    ipc.of.world.emit('device_access_event', {
                      deviceType: 'RFID',
                      id: '',
                      major: '',
                      minor: '',
                      access: false,
                      //access: '0'
                    });
                    break;
                  case 'guest-in':
                    ipc.of.world.emit('MQTT_IN_ROOM_EVENT', {
                      "UserId":"ocean-2a0da960-0a19-4a75-b726-4fd58ca3d55d",
                      "inStateroom":false
                    });
                    break;
                  case 'guest-in2':
                    ipc.of.world.emit('guest_access_event', {
                      "UserId":"ocean-2a0da960-0a19-4a75-b726-4fd58ca3d55d",
                      "inStateroom":false
                    });
                    break;
                  case 'guest-out':
                    ipc.of.world.emit('guest_access_event', {
                      "UserId":"ocean-2a0da960-0a19-4a75-b726-4fd58ca3d55d",
                      "inStateroom":false
                    });
                    break;
                  case 'guest-out2':
                    ipc.of.world.emit('guest_access_event', {
                      "UserId":"ocean-2a0da960-0a19-4a75-b726-4fd58ca3d55d",
                      "inStateroom":false
                    });
                    break;
                }
                process.exit(0);
            }
        );
        ipc.of.world.on(
            'disconnect',
            function () {
                ipc.log('disconnected from world');
            }
        );
        ipc.of.world.on(
            'app.message',
            function (data) {
                ipc.log('got a message from world : ', data);
            }
        );

        console.log(ipc.of.world.destroy);
    }
);
}
