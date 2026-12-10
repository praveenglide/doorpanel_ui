#!/bin/zsh
# http://10.127.193.99/xiaccess/
# @ccongdon, @Alex Sprangers, @Nithish Reddy Khambam, or @cody should have the password for dpadmin
set -e
PANEL=${1:-10.24.102.4} # XS M108 = 10.24.102.7, A734 = 10.24.103.7
ROOT_USER=${2:-edgeadm} # edgeadm on new devices, root on old devices (pre-2024)
JUMPBOX=${3:-dpadmin@10.127.193.99} # XS
ARCH=${4:-}
echo "PANEL: $PANEL"
echo "ROOT_USER: $ROOT_USER"
echo "XIACCESS: $JUMPBOX"
echo "ARCH: $ARCH"
#XIACCESS=172.29.192.49 # CB
ssh-keygen -R ${PANEL}
# I think the ssh fingerprint might be changing due to SELinux? Maybe a reason for the odd ldd errors too?
#ssh-keyscan -oProxyJump=${JUMPBOX} -H ${PANEL} >> ~/.ssh/known_hosts
ssh ${JUMPBOX} "ssh-keyscan -H ${PANEL}" >> ~/.ssh/known_hosts
#scp -O -J ${JUMPBOX} pkg/*.tar.gz ${ROOT_USER}@${PANEL}:trident-doorpanel.latest.tar.gz
#scp -O -J ${JUMPBOX} scripts/install.sh ${ROOT_USER}@${PANEL}:install.sh
rsync -avz --progress -e "ssh -J ${JUMPBOX}" pkg/*${ARCH}.tar.gz ${ROOT_USER}@${PANEL}:trident-doorpanel.latest.tar.gz
rsync -avz --progress -e "ssh -J ${JUMPBOX}" scripts/install.sh ${ROOT_USER}@${PANEL}:install.sh
ssh -J ${JUMPBOX} ${ROOT_USER}@${PANEL} "echo 'running install.sh' && \
  chmod +x install.sh && \
  ./install.sh
"

rsync -azv -e "ssh -J ${JUMPBOX}" $ROOT_USER@$PANEL:'wayland*.png' .
rsync -azv -e "ssh -J ${JUMPBOX}" $ROOT_USER@$PANEL:'screenshot*.png' .

## OLD PANEL
# root@AccessPanel-C429:~# cat /etc/systemd/system/panel-ui.service 
# [Unit]
# Description=Door Panel UI
# After=rc-local.service
# 
# [Service]
# ExecStartPre=/bin/sleep 25
# ExecStart=/opt/panel-ui/run-ui.sh
# Restart=always
# RestartSec=10
# 
# [Install]
# WantedBy=default.target

## NEW PANEL
# use this to fix "error: XDG_RUNTIME_DIR not set in the environment."
#./fix-sun-panel.sh

# root@AccessPanel-L105:~# cat /etc/systemd/user/panel-ui.service 
# [Unit]
# Description=Door Panel UI
# After=rc-local.service
# 
# [Service]
# ExecStartPre=/bin/sleep 10
# ExecStart=/opt/panel-ui/run-ui.sh
# Restart=always
# RestartSec=10
# [Install]
# WantedBy=default.target