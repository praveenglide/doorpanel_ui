#!/bin/bash
# Transition of panel-ui to the USER systemd service
# 1. stop, disable and remove old system service
systemctl stop panel-ui
systemctl disable panel-ui
rm -f /etc/systemd/system/panel-ui.service
systemctl daemon-reload
# 2. rsync / untar contents of the /opt/panel-ui directory replacing an old one​
# 3. create new user service
cat << 'EoF' > /etc/systemd/user/panel-ui.service
[Unit]
Description=Door Panel UI
After=rc-local.service

[Service]
ExecStartPre=/bin/sleep 10
ExecStart=/opt/panel-ui/run-ui.sh
Restart=always
RestartSec=10

[Install]
WantedBy=default.target
EoF
# 4. reload / enable service
systemctl daemon-reload
systemctl --user daemon-reload
systemctl --user enable panel-ui
# 5. enable lingering for root
#    ref. https://wiki.archlinux.org/title/systemd/User
loginctl enable-linger root
# 6. reboot
reboot