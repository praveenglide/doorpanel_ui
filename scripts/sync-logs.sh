#!/bin/zsh

hosts=(
#  "10.24.102.14 root a103"
#  "10.24.102.11 root r617"
#  "10.24.102.12 edgeadm r730"
#  "10.24.102.4 root a304"
#  "10.24.102.5 edgeadm m108"
#  "10.24.106.29 edgeadm CLPORT mj"
#  "10.24.106.64 edgeadm CLSTBD mj"
#  "10.24.106.69 edgeadm XP-CLSTBD xp"
#  "10.24.101.10 root a334 ru"
#  "10.24.98.65 root e204 ru"
#  "10.24.102.97 root d416 ru"
#  "10.24.102.87 root e419 ru"
#  "10.24.108.98 root c714 ru"
#  "10.24.102.75 root c411 ru"
#  "10.24.108.165 root d708 ru"
#  "10.24.100.170 root d326 ru"
#  "10.24.101.143 root d325 ru"
#  "10.24.106.181 root b615 ru"
#  "10.24.100.112 root b303 ru"
#  "10.24.98.162 root r256 ru"
#  "10.24.109.165 root a742 ru"
#  "10.24.98.108 root a212 ru"
#  "10.24.98.182 root p216 ru"
#  "10.24.106.90 root B621 di"
#  "10.24.109.119 root E714 ep"
#  "10.24.99.159 root c217 rp"
#  "10.24.98.199 root c216 rp"
#  "10.24.108.105 edgeadm 12428 su"
#  "10.24.110.186 edgeadm 17424 su"
#  "10.24.108.63 root A702 mj"
#  "10.24.102.6 root C429 xiaccess-xs"
#  "10.24.100.22 edgeadm 5206 root@remote-xicms-exm-svc.st.ocean.com"
#  "10.24.106.7 root E618 ex"
#  "10.24.104.215 root R528 xp"
#  "10.24.102.44 root B404 mj"
#  "10.24.97.82 root E110 yp"
#  "10.24.102.5 edgeadm l105"
#  "10.24.102.4 edgeadm M108 xiaccess-xs"
#  "10.24.102.6 root C429 xiaccess-xs"
#  "10.24.102.10 root A304 xiaccess-xs"
#  "10.24.99.125 root 51019 rp"
#  "10.24.110.29 edgeadm 16411 su"
#  "10.24.102.31 root R412 xp"
#  "10.24.104.45 root C532 xp"
#  "10.24.100.226 edgeadm 5230 su"
#  "10.24.97.138 edgeadm 10107 su"
#  "10.24.96.24 edgeadm 10108 su"
#  "10.24.105.121 root C526 rp"
#  "10.24.100.146 root D323 rp"
  "10.24.97.114 root M112 rp"
)

jump="${5:-xiaccess-xs}"
echo "Using SSH jump host: $jump"
timestamp=$(date +%Y%m%d-%H%M)

# Check if $PASS is set
if [ -z "$PASS" ]; then
  echo "use \"PASS='(password)' npm run sync-logs\" instead"
  exit 1
fi

make_proxy() {
  if [ -z "$JUMPPASS" ]; then
    echo "ssh -o StrictHostKeyChecking=no -o UserKnownHostsFile=/dev/null $jump nc $1 22"
  else
    echo "sshpass -p \"$JUMPPASS\" ssh -o StrictHostKeyChecking=no -o UserKnownHostsFile=/dev/null $jump nc $1 22"
  fi
}

for host in "${hosts[@]}"; do
  set -- ${(s: :)host}
  ip=$1
  user=$2
  label=$3
  jump="${4:-xiaccess-xs}"
  folder="log/${jump}-${label}-${ip}/${timestamp}/"

  figlet "$label"
  echo "$label"
  echo "$ip"
  echo "$jump"
  echo "$folder"
  echo "$PASS"
  echo "Sync start..."

  set -x
  # ssh-keygen
  ssh-keygen -R $ip
  #ssh-copy-id -o ProxyJump=$jump $user@$ip
  if [ -n "$5" ]; then
    arch="$5"
    echo "arch: $arch (from arg)"
  elif [ -f "${folder}/arch.txt" ]; then
    arch=$(cat "${folder}/arch.txt")
    echo "arch: $arch (cached)"
  else
    arch=$(sshpass -p "$PASS" ssh -o ProxyCommand="$(make_proxy $ip)" "$user@$ip" "uname -m")
    echo "arch: $arch"
    mkdir -p "${folder}/"
    echo "$arch" > "${folder}/arch.txt"
  fi
  set +e

  # copy existing files
  #sshpass -p "$PASS" rsync -azv -e "ssh -J $jump" \
  #  "$user@$ip:/var/log/panel-ui/*" \
  #  "$user@$ip:/opt/panel-ui/timestamp.txt" \
  #  "$user@$ip:/var/opt/panel-ui/doorname.txt" \
  #  "$user@$ip:/opt/panel-ui/run-ui.conf" \
  #  "$user@$ip:/var/opt/panel-ui/suites.txt" \
  #  "${folder}/"
  #rsync -azv -e "ssh -J $jump" $user@$ip:'/var/log/panel-ui/*' ${folder}/
  #rsync -azv -e "ssh -J $jump" $user@$ip:'/opt/panel-ui/timestamp.txt' ${folder}/
  #rsync -azv -e "ssh -J $jump" $user@$ip:'/var/opt/panel-ui/doorname.txt' ${folder}/
  #rsync -azv -e "ssh -J $jump" $user@$ip:'/opt/panel-ui/run-ui.conf' ${folder}/run-ui.conf
  #rsync -azv -e "ssh -J $jump" $user@$ip:'/var/opt/panel-ui/suites.txt' ${folder}/suites.txt
  # copy existing screenshots
  #rsync -azv -e "ssh -J $jump" $user@$ip:'wayland*.png' ${folder}/
  #rsync -azv -e "ssh -J $jump" $user@$ip:'screenshot*.png' ${folder}/
  
  # mount directory before changing files
  #ssh -J $jump $user@$ip "echo 'deploying run-ui.conf $ip' && \
  #  sudo mount -o remount,rw / && \
  #  set +e && \
  #  sudo mount -o remount,rw /opt && \
  #  set -e
  #"

  # sync local run-ui.conf
  #if [ "$arch" = "arm64" ]; then
  #  rsync -azv -e "ssh -J $jump" scripts/run-ui.$arch.conf $user@$ip:'/tmp/run-ui.conf'
  #  ssh -J $jump $user@$ip "sudo mv /tmp/run-ui.conf /opt/panel-ui/run-ui.conf"
  #else
  #  rsync -azv -e "ssh -J $jump" scripts/run-ui.$arch.conf $user@$ip:'/opt/panel-ui/run-ui.conf'
  #fi
  #rsync -azv -e "ssh -J $jump" $user@$ip:'/opt/panel-ui/run-ui.conf' ${folder}/run-ui.conf
  
  # restart panel-ui
  #if [ "$arch" = "arm64" ]; then
  #  echo $ip
  #  ssh -J $jump $user@$ip "sudo -i runuser -l root -c 'systemctl --user restart panel-ui.service' && \
  #    sleep 10
  #  "
  #else
  #  echo $ip
  #  ssh -J $jump $user@$ip "systemctl restart panel-ui && \
  #    sleep 10
  #  "
  #fi

  # remove existing screenshots
  #if [ "$arch" = "arm64" ]; then
  #  echo $ip
  #  ssh -J $jump $user@$ip "set +e && \
  #    rm *.png && \
  #    set -e && \
  #    sleep 10
  #  "
  #else
  #  echo $ip
  #  ssh -J $jump $user@$ip "set +e && \
  #    rm *.png && \
  #    set -e && \
  #    sleep 10
  #  "
  #fi
  
  # take new screenshots
  if [ "$arch" = "aarch64" ]; then
    echo $ip
    sshpass -p "$PASS" ssh -o ProxyCommand="$(make_proxy $ip)" "$user@$ip" "top -b -n 1 | head -n 40 > /tmp/top_cpu.txt && \
      top -b -n 1 -o %MEM | head -n 40 > /tmp/top_mem.txt && \
      df > /tmp/df.txt && \
      sudo -i systemctl --user status panel-ui > /tmp/systemctl.txt && \
      sudo -i journalctl --user-unit=panel-ui -a > /tmp/journalctl.txt && \
      sudo -i weston-screenshooter && \
      sudo find /home/root /root -maxdepth 1 -name 'wayland*.png' -exec sudo chown $user {} \; -exec sudo mv {} /home/$user/ \; && \
      ls -la /home/$user/"
  else
    echo $ip
    sshpass -p "$PASS" ssh -o ProxyCommand="$(make_proxy $ip)" "$user@$ip" "top -b -n 1 | head -n 40 > /tmp/top_cpu.txt && \
      top -b -n 1 -o %MEM | head -n 40 > /tmp/top_mem.txt && \
      df > /tmp/df.txt && \
      systemctl status panel-ui > /tmp/systemctl.txt && \
      journalctl -u panel-ui -a > /tmp/journalctl.txt && \
      timeout 30s bash -c 'DISPLAY=:0 import -window root /tmp/screenshot.png' && ls -la"
  fi

  # copy new screenshots
  sshpass -p "$PASS" rsync -azv -e "ssh -o ProxyCommand='$(make_proxy $ip)'" \
    $user@$ip:'/var/log/panel-ui/*' \
    $user@$ip:'/opt/panel-ui/timestamp.txt' \
    $user@$ip:'/var/opt/panel-ui/doorname.txt' \
    $user@$ip:'/opt/panel-ui/run-ui.conf' \
    $user@$ip:'/opt/panel-ui/run-ui.sh' \
    $user@$ip:'/var/opt/panel-ui/suites.txt' \
    $user@$ip:'/var/opt/panel-app/config.json' \
    $user@$ip:'/tmp/top_cpu.txt' \
    $user@$ip:'/tmp/top_mem.txt' \
    $user@$ip:'/tmp/df.txt' \
    $user@$ip:'/tmp/systemctl.txt' \
    $user@$ip:'/tmp/journalctl.txt' \
    $user@$ip:'/tmp/wayland*.png' \
    $user@$ip:'/tmp/screenshot*.png' \
    $user@$ip:'/etc/xdg/weston/weston.ini' \
    "${folder}/"

  # deploy
  #npm run deploy -- $ip $user $jump $arch

  # get journalctl
  #if [ "$arch" = "aarch64" ]; then
  #  echo $ip
  #  sshpass -p "$PASS" ssh -J "$jump" "$user@$ip" "sudo -i runuser -l root -c 'systemctl --user status panel-ui.service' > journalctl.txt"
  #else
  #  echo $ip
  #  sshpass -p "$PASS" ssh -J "$jump" "$user@$ip" "journalctl -u panel-ui -a > journalctl.txt"
  #fi
  # copy journalctl
  #sshpass -p "$PASS" rsync -azv -e "ssh -J $jump" \
  #  "$user@$ip:journalctl.txt" \
  #  "${folder}/"

  #sshpass -p "$PASS" ssh -J "$jump" "$user@$ip" "top -b -n 1 | head -n 40 > top_cpu.txt && \
  #  top -b -n 1 -o %MEM | head -n 40 > top_mem.txt && \
  #  systemctl --user status panel-ui > systemctl.txt"

  #sshpass -p "$PASS" rsync -azv -e "ssh -J $jump" \
  #  "$user@$ip:top_cpu.txt" \
  #  "$user@$ip:top_mem.txt" \
  #  "$user@$ip:systemctl.txt" \
  #  "${folder}/"

  set -e
  set +x
  echo "...Sync end"
done
