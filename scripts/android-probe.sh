#!/usr/bin/env bash
# android-probe.sh - round-1 diagnostics against a real Android device.
#
# WHY A SEPARATE FILE RATHER THAN INLINE YAML. The emulator action's `script`
# input is required, and its purpose is "run this inside the booted emulator".
# Keeping the probe in a version-controlled file means what runs is reviewable
# in a diff, rather than a shell blob buried in a workflow - and this repo has
# been bitten repeatedly by logic that exists but cannot be read.
#
# ROUND 2 ASSERTS, but only against facts already measured on a real phone:
# installed package, version 0.3.0/code 3, live process after launch and after
# BACK, at least ten registered widget providers, and a non-empty screenshot.
# Every assertion is checked at the END, so one failure never throws away the
# diagnostics that make a red run useful.
#
# Deliberately no `set -e`. One failed probe must not hide the other twelve.

APK="${1:-android/app/build/outputs/apk/debug/app-debug.apk}"
PKG="com.shos.secure"

FAILURES=""
check() {
  if [ "$1" = "ok" ]; then
    echo "ASSERT PASS: $2"
  else
    echo "ASSERT FAIL: $2"
    FAILURES="${FAILURES}
  - $2"
  fi
}

say() { echo ""; echo "########## $* ##########"; }

say "environment"
echo "date:   $(date -u)"
echo "pwd:    $(pwd)"
echo "whoami: $(whoami)"

say "kvm availability (is the emulator hardware accelerated?)"
if [ -e /dev/kvm ]; then
  echo "/dev/kvm EXISTS"
  ls -l /dev/kvm || true
  stat -c '%A %U %G' /dev/kvm || true
  [ -r /dev/kvm ] && echo "readable: yes" || echo "readable: NO - udev rule did not apply"
else
  echo "/dev/kvm DOES NOT EXIST - emulator will run in software mode and be very slow"
fi

say "adb devices"
adb devices -l || true

say "device identity"
for prop in ro.product.model ro.build.version.release ro.build.version.sdk \
            ro.product.cpu.abi ro.kernel.qemu ro.hardware; do
  echo "$prop = $(adb shell getprop $prop 2>/dev/null | tr -d '\r')"
done

say "installing the app"
adb install -r "$APK" 2>&1 || echo "INSTALL FAILED"

say "is the package actually installed?"
adb shell pm list packages | grep -i shos || echo "PACKAGE NOT FOUND"
adb shell dumpsys package "$PKG" 2>/dev/null \
  | grep -iE 'versionName|versionCode|targetSdk|minSdk|firstInstallTime' | head -10 || true
adb shell pm list packages 2>/dev/null | grep -qx "package:$PKG" \
  && check ok "package $PKG installed" || check no "package $PKG installed"
VER=$(adb shell dumpsys package "$PKG" 2>/dev/null | tr -d '\r' | grep -m1 -o 'versionName=[^ ]*' | cut -d= -f2)
[ "$VER" = "0.3.0" ] && check ok "versionName 0.3.0 (saw ${VER:-none})" \
  || check no "versionName 0.3.0 (saw ${VER:-none})"

say "granted runtime permissions"
adb shell dumpsys package "$PKG" 2>/dev/null \
  | sed -n '/runtime permissions/,/install permissions/p' | head -25 || true

say "launching"
adb logcat -c
# The signing hard cut changed applicationId to com.shos.secure but LEFT the
# Java namespace (and therefore the Activity class) as com.shos.app. Using
# "$PKG/.MainActivity" here looks right and always fails with "Activity class
# does not exist" — the same mistake a human would make reading the manifest.
adb shell am start -n "$PKG/com.shos.app.MainActivity" 2>&1 || echo "AM START FAILED"
sleep 15

say "is our activity actually focused?"
adb shell dumpsys window 2>/dev/null | grep -iE 'mCurrentFocus|mFocusedApp' || true

say "is our activity resumed (rather than crashed back to launcher)?"
adb shell dumpsys activity activities 2>/dev/null | grep -i shos | head -20 || true

say "crash buffer (empty means no native crash)"
adb logcat -d -b crash -v brief 2>&1 | tail -40 || true

say "fatal errors and anything naming our package"
adb logcat -d -v brief 2>&1 | grep -iE 'FATAL|AndroidRuntime|shos' | tail -50 || true

say "FLAG_SECURE - is it actually applied to the window?"
# Set unconditionally in MainActivity.onCreate. This is pure OS behaviour and is
# completely unobservable in a browser, so it has never been verified anywhere.
# NOTE: exact dumpsys output differs between Android versions; round 2 asserts
# on whatever this prints, not on a guess made beforehand.
adb shell dumpsys window windows 2>/dev/null | grep -iE 'SECURE|shos' | head -30 || true
echo "--- flags section ---"
adb shell dumpsys window 2>/dev/null | grep -i -A3 'FLAG_SECURE' | head -20 || echo "no FLAG_SECURE token in dumpsys"

say "registered widget providers (11 in the manifest)"
# Registration in AndroidManifest and presence in the system's AppWidgetService
# registry are DIFFERENT facts. The OS registry is what a widget picker shows.
adb shell dumpsys appwidget 2>/dev/null | grep -iE 'shos' | head -40 || true
echo "--- provider count as the OS sees it ---"
PROVIDERS=$(adb shell dumpsys appwidget 2>/dev/null | grep -icE "$PKG/" | tr -d '\r')
echo "${PROVIDERS:-0}"
[ "${PROVIDERS:-0}" -ge 10 ] && check ok "widget providers registered (${PROVIDERS:-0})" \
  || check no "widget providers registered (${PROVIDERS:-0})"

say "webview devtools socket (would allow driving the React layer)"
# Capacitor enables WebView debugging on debuggable builds. If this socket
# exists, the existing Playwright suite could potentially be pointed at the
# NATIVE WebView rather than only at the web build - which would be a large
# win, and is worth knowing before designing round 2.
adb shell cat /proc/net/unix 2>/dev/null | grep -i webview | head -10 || echo "no webview devtools socket found"
PID=$(adb shell pidof "$PKG" 2>/dev/null | tr -d '\r')
echo "app pid: ${PID:-none}"
[ -n "$PID" ] && adb shell cat /proc/net/unix 2>/dev/null | grep -i "webview_devtools_remote_${PID}" || true

say "process alive?"
# One pidof sample is too brittle on a cold emulator: the app can still be
# settling when the first sample is taken, and the BACK probe below then finds
# it alive. Poll briefly before declaring a launch failure.
PID=""
for attempt in 1 2 3 4 5 6 7 8 9 10; do
  PID=$(adb shell pidof "$PKG" 2>/dev/null | tr -d '\r')
  [ -n "$PID" ] && break
  sleep 2
done
echo "${PID:-PROCESS NOT RUNNING - the app died}"
[ -n "$PID" ] && check ok "process alive after launch (pid $PID)" \
  || check no "process alive after launch"

say "screenshot (so a human can look at it)"
# Round 1 cannot judge whether the UI looks right, but a human can. This is the
# one thing an emulator genuinely adds that a browser test cannot do.
mkdir -p android-probe-artifacts
adb exec-out screencap -p > android-probe-artifacts/01-home-after-launch.png 2>/dev/null \
  && echo "captured android-probe-artifacts/01-home-after-launch.png" \
  || echo "screencap failed"
[ -s android-probe-artifacts/01-home-after-launch.png ] \
  && check ok "home screenshot captured" || check no "home screenshot captured"

say "press BACK and see whether we survive"
adb shell input keyevent 4
sleep 3
PID_AFTER=$(adb shell pidof "$PKG" 2>/dev/null | tr -d '\r')
[ -n "$PID_AFTER" ] \
  && { echo "still alive after back: yes (pid $PID_AFTER)"; check ok "process alive after BACK"; } \
  || { echo "still alive after back: NO"; check no "process alive after BACK"; }
adb shell dumpsys window 2>/dev/null | grep -iE 'mCurrentFocus' || true
adb exec-out screencap -p > android-probe-artifacts/02-after-back.png 2>/dev/null || true

say "round 2 probe complete"
if [ -n "$FAILURES" ]; then
  echo "ASSERTIONS FAILED:$FAILURES"
  exit 1
fi
echo "all round-2 assertions passed"
exit 0