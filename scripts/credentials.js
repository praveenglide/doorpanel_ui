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

const type = process.argv[2] || 'a';

ipc.config.id = 'client';
ipc.config.retry = 1500;
ipc.config.maxRetries = 5;

const { baseObj, baseObj2, baseObj3 } = require('./event');
const { CREDENTIAL_ADD, CREDENTIAL_REMOVE, CREDENTIAL_REMOVE_ALL } = require('../app/actions/actionTypes');

ipc.connectTo(
    'world',
    '/tmp/mysock',
    function () {
        ipc.of.world.on(
            'connect',
            function () {
                switch (type) {
                  case 'add1':
                    ipc.of.world.emit('credential_add_event', baseObj);
                    break;
                  // major and minor versions can be obtained through https://ocean-hospitality-ui.xs.ocean.com:8443/guest-services > Device MGMT > convert Major and Minor from decimal to hexadecimal and prepend 0x to the hex code and put in here
                  case 'add2':
                    ipc.of.world.emit('credential_add_event', baseObj2);
                    break;
                  case 'add3':
                    ipc.of.world.emit('credential_add_event', baseObj3);
                    break;
                  case 'add4':
                    ipc.of.world.emit('credential_add_event',
                    {
                      deviceType: 'BLE',
                      id: 'c93c1eb6855511e4b116123b93f75cba',
                      major: '0',
                      minor: '0x03fe',
                    });
                    break;
                  case 'remove1':
                    ipc.of.world.emit('credential_remove_event', baseObj);
                    break;
                  case 'remove2':
                    ipc.of.world.emit('credential_remove_event', baseObj2);
                    break;
                  case 'remove3':
                    ipc.of.world.emit('credential_remove_event', baseObj3);
                    break;
                  case 'remove_all':
                    ipc.of.world.emit('credential_clear_all_event');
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

        ipc.of.world.destroy;
    }
);