#!/usr/bin/env zsh
# DON'T EXECUTE THIS DIRECTLY; PASTE INTO TERMINAL ACCORDING TO YOUR USE

# Khởi tạo biến môi trường
export PATH="$HOME/.dicho-dev/go/bin:/opt/local/bin:$PATH"
export ANDROID_HOME="$HOME/Library/Android/sdk"
export PATH="$ANDROID_HOME/platform-tools:$ANDROID_HOME/emulator:$PATH"
export JAVA_HOME="$(/usr/libexec/java_home -v 17)"
export PATH="$(/opt/local/bin/ruby3.4 -e 'print Gem.user_dir')/bin:$PATH"

# Start
colima start && pushd backend && make deps && make run &>/dev/null &; popd  # Backend
pushd frontend && for p in 8082 58080 59000; do adb reverse tcp:$p tcp:$p; done; npm run android && popd

# Stop
killall dicho dicho-keygen dicho-migrate
pushd backend && docker compose --profile app down && colima stop && popd
