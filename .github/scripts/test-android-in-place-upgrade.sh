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

# Android 12–14 dumpsys output may expose ceDataInode without deDataInode.
# Read both actual app-data directory inodes directly on the disposable,
# root-capable CI emulator instead of depending on version-specific text.
echo "Enabling root shell on disposable CI emulator to verify CE/DE directories."
adb root >/dev/null
adb wait-for-device

get_user_data_inodes() {
  local ce de
  ce="$(adb shell "stat -c %i /data/user/0/$PACKAGE" 2>/dev/null | tr -d '\r')"
  de="$(adb shell "stat -c %i /data/user_de/0/$PACKAGE" 2>/dev/null | tr -d '\r')"
  if ! [[ "$ce" =~ ^[0-9]+$ && "$de" =~ ^[0-9]+$ ]]; then
    echo "ERROR: Could not read numeric CE/DE app-data directory inodes." >&2
    echo "CE inode output: $ce" >&2
    echo "DE inode output: $de" >&2
    return 1
  fi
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
