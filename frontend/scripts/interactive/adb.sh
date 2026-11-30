#!/usr/bin/env bash
# Trợ giúp thao tác điện thoại Android thật cho kiểm thử tương tác (adb không có trong PATH, xem docs/frontend/dev-environment.md).
#   ./scripts/interactive/adb.sh setup               # adb reverse 8082 58080 59000, đánh thức máy
#   ./scripts/interactive/adb.sh open "cook?mealId=ID"  # mở deep link dichothongminh://<route>
#   ./scripts/interactive/adb.sh shot [tệp.png]      # chụp màn hình (mặc định /tmp/interactive-shot.png)
#   ./scripts/interactive/adb.sh tap X Y             # chạm theo tọa độ ảnh chụp (SM-G610F: 1080×1920)
#   ./scripts/interactive/adb.sh swipe X1 Y1 X2 Y2   # vuốt; ./adb.sh back = phím quay lại
set -euo pipefail
export ANDROID_HOME="${ANDROID_HOME:-$HOME/Library/Android/sdk}"
export PATH="$ANDROID_HOME/platform-tools:$PATH"
PKG=com.nhom7.dichothongminh
case "${1:-}" in
  setup) adb devices; for p in 8082 58080 59000; do adb reverse "tcp:$p" "tcp:$p"; done; adb shell input keyevent KEYCODE_WAKEUP ;;
  open) adb shell am start -a android.intent.action.VIEW -d "dichothongminh://${2:?route}" "$PKG" >/dev/null ;;
  shot) adb exec-out screencap -p > "${2:-/tmp/interactive-shot.png}"; echo "${2:-/tmp/interactive-shot.png}" ;;
  tap) adb shell input tap "${2:?x}" "${3:?y}" ;;
  swipe) adb shell input swipe "${2:?}" "${3:?}" "${4:?}" "${5:?}" 400 ;;
  back) adb shell input keyevent 4 ;;
  *) sed -n 2,9p "$0"; exit 1 ;;
esac
