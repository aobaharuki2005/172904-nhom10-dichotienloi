#!/bin/bash
# login.sh email  (từ màn chào)
export PATH="$HOME/Library/Android/sdk/platform-tools:$PATH"
adb shell input tap 540 1618; sleep 2
adb shell input tap 500 440; adb shell input text "$1"
adb shell input tap 500 717; adb shell input text "MatKhau123"
adb shell input keyevent 4; sleep 1
adb shell input tap 540 1795; sleep 6
