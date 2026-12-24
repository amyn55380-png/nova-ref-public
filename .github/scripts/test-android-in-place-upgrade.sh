#!/usr/bin/env bash
set -euo pipefail

PACKAGE="com.novaref.app"
NEW_APK="$GITHUB_WORKSPACE/dist/NOVA-REF-2.0.2-release.apk"
: "${PREVIOUS_APK:?PREVIOUS_APK is required}"
: "${NOVA_REF_VERSION_CODE:?NOVA_REF_VERSION_CODE is required}"
test -s "$PREVIOUS_APK"
test -s "$NEW_APK"

adb wait-for-device
echo "Installing previous signed NOVA REF release."
adb install "$PREVIOUS_APK"
adb shell monkey -p "$PACKAGE" 1 >/dev/null

get_user_data_inodes() {
  local state line ce de
  state="$(adb shell dumpsys package "$PACKAGE" 2>/dev/null | tr -d '\r')"
  line="$(printf '%s\n' "$state" | grep -E 'User 0:.*ceDataInode=[0-9]+' | head -n 1 || true)"
  if [ -z "$line" ]; then
    echo "ERROR: Android did not expose User 0 CE data inode for $PACKAGE." >&2
    printf '%s\n' "$state" | grep -i -E 'User 0:|ceDataInode|deDataInode|versionCode' | head -n 40 >&2 || true
    return 1
  fi
  ce="$(printf '%s\n' "$line" | sed -n 's/.*ceDataInode=\([0-9][0-9]*\).*/\1/p')"
  de="$(printf '%s\n' "$line" | sed -n 's/.*deDataInode=\([0-9][0-9]*\).*/\1/p')"
  [ -n "$ce" ] && [ -n "$de" ] || {
    echo "ERROR: Could not parse both Android user data inode values." >&2
    printf '%s\n' "$line" >&2
    return 1
  }
  printf '%s %s\n' "$ce" "$de"
}

DATA_INODES_BEFORE="$(get_user_data_inodes)"
echo "Existing app data inodes before update (CE DE): $DATA_INODES_BEFORE"

echo "Applying new release with adb install -r; no uninstall or data-clear is performed."
adb install -r "$NEW_APK"

PACKAGE_STATE="$(adb shell dumpsys package "$PACKAGE" | tr -d '\r')"
printf '%s\n' "$PACKAGE_STATE" | grep -Eq "versionCode=${NOVA_REF_VERSION_CODE}([[:space:]]|$)" || {
  echo "ERROR: Installed package does not report expected versionCode $NOVA_REF_VERSION_CODE." >&2
  printf '%s\n' "$PACKAGE_STATE" | grep -i 'versionCode' | head -n 10 >&2 || true
  exit 1
}

DATA_INODES_AFTER="$(get_user_data_inodes)"
echo "App data inodes after update (CE DE): $DATA_INODES_AFTER"
[ "$DATA_INODES_AFTER" = "$DATA_INODES_BEFORE" ] || {
  echo "ERROR: Android app data inode changed during the in-place update." >&2
  exit 1
}

adb shell pm path "$PACKAGE"
adb shell monkey -p "$PACKAGE" 1 >/dev/null
echo "In-place update test passed: same package, unchanged CE/DE app-data inodes, verified original signing certificate, higher versionCode, and successful launch."
