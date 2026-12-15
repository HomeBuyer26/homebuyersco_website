#!/bin/sh
set -eu

key="${FACEBOOK_VM_KEY_PATH:-$HOME/.config/homebuyersco/facebook-vm.key}"
timestamp=$(date +%s)
chrome=0
if pgrep -u "$(id -u)" -x chrome >/dev/null 2>&1 ||
   pgrep -u "$(id -u)" -x chromium >/dev/null 2>&1; then
  chrome=1
fi

signature=$(printf 'homebuyersco-vm-v1\n%s\n%s' "$timestamp" "$chrome" |
  openssl dgst -sha256 -sign "$key" | openssl base64 -A)
curl --fail --silent --show-error --max-time 15 --output /dev/null \
  --request POST \
  --header "X-Heartbeat-Time: $timestamp" \
  --header "X-Heartbeat-Chrome: $chrome" \
  --header "X-Heartbeat-Signature: $signature" \
  https://homebuyersco.com/api/facebook-vm-health
