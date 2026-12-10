#!/bin/bash
# https://gxicloud.slack.com/archives/C07QYP9TXP1/p1743724624591339
# apparently some panels are missing x config to rotate the files
mount -o remount,rw /
cp /etc/xdg/xfce4/xinitrc /etc/xdg/xfce4/xinitrc.bak
set +e
cp /root/.xinitrc-doorpanel /root/.xinitrc-doorpanel.bak
set -e
scp 10.24.109.33:/etc/xdg/xfce4/xinitrc /etc/xdg/xfce4/xinitrc
scp 10.24.109.33:/root/.xinitrc-doorpanel /root/.xinitrc-doorpanel
reboot
