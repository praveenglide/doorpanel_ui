#!/bin/bash
# this script is copied to the panel to install a development build that was prevously scp'd to ~/trident-doorpanel.latest.tar.gz
#  to the panel
set -e
ARCH_RAW=$(uname -m)
ARCH=${ARCH_RAW/aarch64/arm64}
if [[ "$ARCH" == "arm64" ]]
then
  # most panels I know have an edgeadm user and the corresponding home directory,
  # but A734 at the XIC at 10.24.103.7 (sun panel?) only has a root user
  # https://gxicloud.slack.com/archives/C089E04GKAB/p1737741142544879
  # so I'm modifying this script to account for that. M108 (star panel) has /home/edgeadm
  #HOMEDIR="/home/edgeadm"
  HOMEDIR="$(pwd)"
else
  HOMEDIR="/root"
fi

cd ${HOMEDIR}
sudo rm -rf ${HOMEDIR}/build/
nice -19 tar xvf trident-doorpanel.latest.tar.gz

# basically we don't use this anymore, the combined package is too big for the panel so we need to upload
# the correct .tar.gz build by platform
echo 'removing extra arch (custom)'
if [[ "$ARCH" == "arm64" ]]
then
  echo 'removing armv7l'
  rm -rf ${HOMEDIR}/build/ocean-door-panel-linux-armv7l/
else
  echo 'removing arm64'
  rm -rf ${HOMEDIR}/build/ocean-door-panel-linux-arm64/
fi

echo 'changing perms'
sudo chown -R root ${HOMEDIR}/build/
sudo chgrp -R root ${HOMEDIR}/build/
sudo chmod -R u+rw,g+r,o+r ${HOMEDIR}/build/

echo 'mounting root'
sudo mount -o remount,rw /
set +e
sudo mount -o remount,rw /opt # this fails on old panels
set -e

echo 'backup run-ui.conf'
date=$(date +"%Y-%m-%d")
sudo cp /opt/panel-ui/run-ui.conf ${HOMEDIR}/run-ui.${date}.conf

echo 'removing old backup'
sudo rm -rf /opt/panel-ui.bak/

echo 'creating new backup'
sudo mv /opt/panel-ui/ /opt/panel-ui.bak/
#sudo rm -r /opt/panel-ui/

echo 'deploying new build'
ls ${HOMEDIR}/build/
sudo mv ${HOMEDIR}/build/ /opt/panel-ui/
set +e
diff /opt/panel-ui/run-ui.conf /opt/panel-ui.bak/run-ui.conf
set -e
sudo mv /opt/panel-ui/run-ui.conf /opt/panel-ui/run-ui.conf.default
sudo cp /opt/panel-ui.bak/run-ui.conf /opt/panel-ui/run-ui.conf

if [[ "$ARCH" == "arm64" && -f "/etc/systemd/system/panel-ui.service" ]]
then
  #echo 'installing sun panel service'
  echo 'sun panel service not installed'
  #/opt/panel-ui/fix-sun-panel.sh
fi

echo 'restarting service (custom)'
if [[ "$ARCH" == "arm64" ]]
then
  #systemctl --user restart panel-ui # this doesn't work
  #sleep 5
  #systemctl --user status panel-ui
  # journalctl --user-unit panel-ui.service -f
  # journalctl --user-unit panel-app -f | grep "access"
  #sudo /sbin/reboot
  #sudo -i runuser -l root -c 'systemctl --user restart panel-ui.service'
  sudo -i systemctl --user restart panel-ui.service

  sleep 20
  # maybe this instead of the above?
  #sudo XDG_RUNTIME_DIR=/run/user/0 systemctl --user restart  panel-ui.service
  #sudo XDG_RUNTIME_DIR=/run/user/0 systemctl --user daemon-reload
  #sudo XDG_RUNTIME_DIR=/run/user/0 systemctl --user enable   panel-app.service
  #sudo XDG_RUNTIME_DIR=/run/user/0 systemctl --user start    panel-app.service

  # how to take a wayland westson screenshot https://gxicloud.slack.com/archives/C02SF712PA5/p1701127156895629?thread_ts=1701120373.037009&cid=C02SF712PA5
  # https://renesas.info/wiki/RZ-G/RZG_weston#Take_a_Screenshot
  # $ weston-screenshooter
  # this works below 
  # sudo su 
  # XDG_RUNTIME_DIR=/run/user/0 WAYLAND_DISPLAY=wayland-0 DISPLAY=:0 weston-screenshooter && chown edgeadm wayland*.png
  sudo env XDG_RUNTIME_DIR=/run/user/0 WAYLAND_DISPLAY=wayland-0 DISPLAY=:0 weston-screenshooter
  sudo chown edgeadm wayland*.png
  DOORNAME=$(cat /var/opt/panel-ui/doorname.txt)
  for f in wayland*.png; do
    if [[ "$f" != *."$DOORNAME".png ]]; then
      mv "$f" "${f%.png}.$DOORNAME.png"
    fi
  done
  # scp edgeadm@10.24.102.4:'*.png' . # in xiaccess-xs
  # if scp doesnt't work:
  # rsync -azv -e "ssh -J xiaccess-xs" edgeadm@10.24.102.7:'*.png' .
  # rsync -azv -e "ssh -J cmo4212@10.125.248.39" edgeadm@10.24.118.112:'*.png' .
  # rsync -azv -e "ssh -o ProxyJump=xiaccess-xs" edgeadm@10.126.160.53:'*.png' .
  # scp xiaccess-xs:'*.png' . && open *.png
else
  systemctl restart panel-ui
  sleep 20
  systemctl status panel-ui
  # journalctl -u panel-ui -a -f
  # DISPLAY=:0 import -window root screenshot_before.png
  DOORNAME=$(cat /var/opt/panel-ui/doorname.txt)
  DISPLAY=:0 import -window root screenshot.$DOORNAME.png
  # scp -oProxyJump=xiaccess-xs root@10.24.102.6:screenshot_before.png .
  # rsync -azv -e "ssh -o ProxyJump=xiaccess-xs" root@10.24.103.10:'screenshot*.png' .
fi

tail -n 100 /var/log/panel-ui/compass-door-ui-*.log