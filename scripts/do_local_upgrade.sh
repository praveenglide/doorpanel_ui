#!/bin/bash
WD=`pwd`
echo "Running from directory: $WD"
chown -R root:root .

echo "Stopping UI..."
systemctl stop panel-ui
sleep 2

echo "Remounting root in RW mode..."
mount -o remount,rw /dev/mmcblk0p1 /

echo "Upgrading UI..."
rm -rf /opt/panel-ui
sync; sleep 2; sync
tar -xvzf trident-doorpanel-*.tar.gz -C /opt
cp -fp run-ui.conf /opt/build/
mv -f /opt/build /opt/panel-ui
chown -R root:root /opt/panel-ui
sync; sleep 3; sync

echo "Installing panel-log-stream..."
[ -d /opt/panel-log-stream ] && rm -rf /opt/panel-log-stream
tar -xvzf panel-log-stream.tar.gz -C /opt
chown -R root:root /opt/panel-log-stream
cp -p panel-log-stream.service /etc/systemd/system/
systemctl daemon-reload
systemctl enable panel-log-stream
mkdir -p /var/log/panel-log-stream


chmod 755 detect-touch.sh
TOUCH=$(./detect-touch.sh)
echo -n "Touchscreen detected: $TOUCH. "
if [[ "$TOUCH" == "EDT" ]]; then
	echo "Patching run-ui.sh..."
	sed -i.bak -r "s/^xinput set-prop 'ssd62xx'/#\0/g; s/^xrandr -o left/#\0/g" /opt/panel-ui/run-ui.sh
else
	echo "Nothing to do"
fi

echo "Remounting root back to RO mode..."
sync; sleep 3; sync
mount -o remount,ro /dev/mmcblk0p1 /

echo "Cleaning up..."
rm -f ./*

echo "Starting UI & panel-log-stream..."
systemctl start panel-log-stream
systemctl start panel-ui