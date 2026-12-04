#!/bin/sh
# Run by LG Input Hook on the Home key. Returns at once; the work runs detached so the input service never waits.
# Opens the custom home screen, then closes the app that was in front (frees memory on TVs with only 1 GB of RAM).
(
  L=luna://com.webos.applicationManager
  echo "$(date)"
  fg=$(/usr/bin/luna-send -n 1 -w 3000 $L/getForegroundAppInfo '{}' | sed -n 's/.*"appId":"\([^"]*\)".*/\1/p')
  echo "foreground: $fg"
  /usr/bin/luna-send -n 1 -w 5000 $L/launch '{"id":"org.local.tvhome"}'
  case "$fg" in
    # never close: nothing, ourselves, LG's launcher, TV tuner and HDMI inputs, or an id with odd characters
    ""|org.local.tvhome|com.webos.app.home|com.webos.app.fullhome|com.webos.app.livetv|com.webos.app.hdmi*|*[!A-Za-z0-9._-]*) echo "kept: $fg" ;;
    *) sleep 1; /usr/bin/luna-send -n 1 -w 3000 $L/closeByAppId "{\"id\":\"$fg\"}" ;;
  esac
) > /tmp/homekey.log 2>&1 </dev/null &
