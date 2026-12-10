# Sweepstakes overview

Sweepstakes is a game played on the door panel for prizes. When a guest unlocks the door using their medallion, they will automatically play sweepstakes (assuming they have enrolled). The door panel will notify the guest if they have won a prize.

Guests must be enrolled before they can play sweepstakes and win prizes. Enrollment occurs at the door panel as well. The guests is walked through a few screens explaining how the game works and they must tap their medallion on the door panel in order to confirm their enrollment. Only one person in the stateroom must enroll in sweepstakes. After that, any guest that successfully authenticates at the door panel will play sweepstakes except for underage guests, who are not allowed to enroll or play.

<br>

# Code architecture

Sweepstakes has its own redux action/state/reducer in the code. These are used to control the enrollment process, keeping track of players and play results, and showing various messages to the user.

Sweepstakes should only be played one time per authentication session (held in the `session` redux state). That means if 3 people are at the door panel authenticating, the system will play each user one at a time in the order that they authenticated until one of the successfully plays sweeps or the authentication session ends. Note that playing sweeps does not mean winning something. Losing or getting a special condition (e.g. the casino is closed) counts as successfully playing. Being underage does not count as playing so if an underage guest plays sweeps, it will move onto the next guest and play them. Once the session is over, sweepstakes can be played again by any valid guest in that room.

The sweepstakes redux state maintains a queue called `playQueue` that keeps track of all the guests currently playing sweeps during a single authentication session. When a guest authenticates and a `MEDALLION_EVENT` is received, that guest is added to the queue in the `READY` state. The system will only play one guest at a time so if another guest is currently playing, it will wait until it gets that guest's results before moving onto the next player. Once a player successfully plays, they are marked as `PLAYED` and no more guests will play sweeps during that authentication session.

Note that after a guest has played, that item is not removed from the queue. It's marked with a certain state (see `SWEEPS_PLAY_STATES`) and the system will determine the next guest in the queue to play based on the states of the items. This is done to prevent a guest from being re-added to the queue during an authentication session after they have played, which could happen if another `MEDALLION_EVENT` is received.

Additionally, once a valid play has occurred and the sweepstakes play session is over, no more guests will be added to the queue during that authentication session. So if a new guests shows up at the door after a valid play has occurred, they will not be added to the queue and they will not play.

<br>

### **Example 1:**

If two guests authenticated at roughy the same time you would end up with a `playQueue` like this:
```
playQueue: [
    {
        medallionId: 'c93c1eb6855511e4b116123b93f75cba-0x0012-0x1111-BLE',
        state: READY
    },
    {
        medallionId: 'c93c1eb6855511e4b116123b93f75cba-0x0012-0x2222-BLE',
        state: READY
    }
]
```

The system would play the first guest in the queue and if the play was successfully, the queue would look like this:

```
playQueue: [
    {
        medallionId: 'c93c1eb6855511e4b116123b93f75cba-0x0012-0x1111-BLE',
        state: PLAYED
    },
    {
        medallionId: 'c93c1eb6855511e4b116123b93f75cba-0x0012-0x2222-BLE',
        state: READY
    }
]
```

A this point, a guest has successfully played sweeps so the play session is over. The second guest in the queue (`0x2222`) will not play.

Note that once a valid play has occurred and the sweepstakes play session is over, no more guests will be added to the queue during that authentication session. So the fact that there were two guests on the queue in this case indicates that they were both added to the queue before the first guest could play sweeps and get their result back.

<br>

### **Example 2:**

If two guests authenticated but the first guest turned out to be underage, the queue would look like this:

```
playQueue: [
    {
        medallionId: 'c93c1eb6855511e4b116123b93f75cba-0x0012-0x1111-BLE',
        state: UNDERAGE
    },
    {
        medallionId: 'c93c1eb6855511e4b116123b93f75cba-0x0012-0x2222-BLE',
        state: READY
    }
]
```

At this point, no guests have successfully played sweeps, so the system would move onto the next guest in the queue (`0x2222`) and play them. Assuming they are not underage, the queue would end up looking like this:

```
playQueue: [
    {
        medallionId: 'c93c1eb6855511e4b116123b93f75cba-0x0012-0x1111-BLE',
        state: UNDERAGE
    },
    {
        medallionId: 'c93c1eb6855511e4b116123b93f75cba-0x0012-0x2222-BLE',
        state: PLAYED
    }
]
```
At this point the sweepstakes play session is over.

<br>

### **Example 3:**

If two guests authenticated and both turned out to be underage, the queue would look like this:

```
playQueue: [
    {
        medallionId: 'c93c1eb6855511e4b116123b93f75cba-0x0012-0x1111-BLE',
        state: UNDERAGE
    },
    {
        medallionId: 'c93c1eb6855511e4b116123b93f75cba-0x0012-0x2222-BLE',
        state: UNDERAGE
    }
]
```

At this point, no guests have successfully played sweeps and there are no more valid guests to play, so the system does nothing. If another guest then authenticated before the auth session was over, it would add them to the queue in the `READY` state:

```
playQueue: [
    {
        medallionId: 'c93c1eb6855511e4b116123b93f75cba-0x0012-0x1111-BLE',
        state: UNDERAGE
    },
    {
        medallionId: 'c93c1eb6855511e4b116123b93f75cba-0x0012-0x2222-BLE',
        state: UNDERAGE
    },
    {
        medallionId: 'c93c1eb6855511e4b116123b93f75cba-0x0012-0x3333-BLE',
        state: READY
    }
]
```

It would then play guest `0x3333` and, assuming they were an adult, the queue would end up in this state:

```
playQueue: [
    {
        medallionId: 'c93c1eb6855511e4b116123b93f75cba-0x0012-0x1111-BLE',
        state: UNDERAGE
    },
    {
        medallionId: 'c93c1eb6855511e4b116123b93f75cba-0x0012-0x2222-BLE',
        state: UNDERAGE
    },
    {
        medallionId: 'c93c1eb6855511e4b116123b93f75cba-0x0012-0x3333-BLE',
        state: PLAYED
    }
]
```
At this point the sweepstakes play session is over.

<br>

# Config

`sweepsHost` - url of the sweepstakes server

* Default: `None`
* Example usage: `--sweepsHost=https://xiplay-rest-api-server.xs.ocean.com`

<br>

`sweepsBanner` - whether or not to show the sweepstakes promotional banner on the lock screen.

* Default: `true`
* Example usage: `--sweepsBanner=false`

<br>

`sweepsStatusPoll` - The number of milliseconds to wait betweens polling the server to see if sweeps is curerntly enabled or disabled. Be careful about modifying this number. If you make it too samll, it can overwhelm the sweepstakes server with requests from all the doors on the ship. Recommended to not go below `600000` (10 minutes).

* Default: `600000`
* Example usage: `--sweepsStatusPoll=900000`

<br>

# Close up BLE reads

In order to enroll in sweepstakes, the user is required to tap their medallion on the door panel as confirmation. Since NFC has proven to be unreliable, sweepstakes also supports close up BLE reads for the same purpose. The rssi threshold value that constitutes at close up BLE read is configurable, but it will likely be something like `-50`, which is generally a few inches away from the unit.

Currently the `panel-app` does not send rssi info to the `panel-ui` so we needed another method to access that info. The `panel-app` does log rssi info in `syslog` however. So another app was created app called `panel-log-service` and it runs on the door panel and reads `syslog` and sends the rssi info over to the `panel-ui`. You can read more about how that apps works in `panel-log-stream/README.md`. During the enrollment process, when an NFC tap is received or the `panel-log-stream` app sends an rssi value above a certain threshold, the user will be allowed to proceed.

<br>

# Special conditions

There are various special conditions or modes that the sweepstakes system can be in outside of normal play.

### **Disabled**
When disabled, no sweepstakes related graphics or messaging will appear in the UI and requests to enroll or play will not be send to the back end server when guests authenticate at the door. There should be little to no sweepstakes related code executing in `panel-app`. Note that if the door is not able to communicate to the sweepstakes server to determine if sweeps is enabled or not, sweeps will default to disabled.

### **Paused**
Sweepstakes can be paused through the admin console. When paused, a message stating something like "sweepstakes is currently paused" will be shown to the user when they play sweepstakes after authenticating.

### **Casino closed**
Guests are not allowed to play sweepstakes when the ship's casino is closed. When this occurs a message stating something like "sweepstakes cannot be played while the casino is closed" will be shown to the user when they play sweepstakes after authenticating.

### **Hidden**
Sweepstakes can be hidden through the admin console. When hidden, guests will not see any sweepstakes graphics or messaging in the UI but the system will continue to play them in the background when they authenticate at the door. This is intended to be used to test the sweepstakes system on a ship without the guests knowing that sweepstakes is running on the door panels. Presumably all the guests would be pre-enrolled and all the prizes would be fake.

<br>

# Testing and debugging

It's recommended to use Redux dev tools when possible for testing and debugging. Sweepstakes makes fairly extensive use of logging as well so reading the log files can be a good way to see what's going on in the system. Generally sweepstakes logs are prefixed with `"sweeps:"`, e.g. `"sweeps: the guest has enrolled in sweepstakes"`.

The sweepstakes code is very sensitive to the sequencing of various events, e.g. how many guests are currently authenticating, the order they authenticate, if they are adults or underage, etc. This is especially true for how data is added to the `playQueue` redux state property. To test specific cases, you will need fine grained control over that sequencing. Using the `mock-ipc` app or the `events.js` script are both good options to send mock ipc data to the `panel-ui` is a good option for doing this.

It's important to test on on a real door panel with real medallions as well. That can highlight any sequences that the code doesn't account for.
