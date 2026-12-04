// Edit these lists. App ids were checked on an LG 55UM7300PUA (US). Find the ids on your TV with:
//   luna-send -n 1 luna://com.webos.applicationManager/listApps '{}'
var NAME = ""; // your name for the greeting, e.g. "Alex" -> "Good morning, Alex". Leave "" for just "Good morning".
// APPS = every app the "All apps" screen offers. pin: true = on the home row by default
// (once you change the row on the TV, your saved row and order are used instead).
var APPS = [
  { title: "YouTube",          appId: "youtube.leanback.v4", pin: true },
  { title: "Prime Video",      appId: "amazon", pin: true },
  { title: "Netflix",          appId: "netflix", pin: true },
  { title: "Peacock",          appId: "com.peacock.tv", pin: true },
  { title: "Disney+",          appId: "com.disney.disneyplus-prod", pin: true },
  { title: "Paramount+",       appId: "com.cbs-all-access.webapp.prod", pin: true },
  { title: "Homebrew Channel", appId: "org.webosbrew.hbchannel", pin: true },
  { title: "YouTube TV",       appId: "youtube.leanback.ytv.v1" },
  { title: "Live TV",          appId: "com.webos.app.livetv" },
  { title: "LG Channels",      appId: "lgchannels.us" },
  { title: "Photo & Video",    appId: "com.webos.app.photovideo" },
  { title: "Music",            appId: "com.webos.app.music" },
  { title: "Screen Share",     appId: "com.webos.app.miracast" },
  { title: "AirPlay",          appId: "airplay" },
  { title: "Web Browser",      appId: "com.webos.app.browser" },
  { title: "LG Content Store", appId: "com.webos.app.discovery" }
  // Apps you install later show up in All apps by themselves (with their TV icon); list one here only
  // to give it a fixed place or rename it. Apps listed here that aren't installed are hidden.
];
// RAIL = small top-right shortcut icons; icon is a key of ICONS in js/main.js.
var RAIL = [
  { title: "Homebrew Channel", appId: "org.webosbrew.hbchannel", icon: "apps" },
  { title: "Inputs (HDMI 1)",  appId: "com.webos.app.hdmi1",     icon: "input" },
  { title: "Browser",          appId: "com.webos.app.browser",   icon: "globe" },
  { title: "Settings",         appId: "com.palm.app.settings",   icon: "gear" }
];
// Picked with the picture button at the top; add your own files here.
var BACKGROUNDS = [
  { name: "Sunset peaks",   file: "css/bg.jpg" },
  { name: "Moonlit peaks",  file: "css/bg-night.jpg" },
  { name: "Aurora",         file: "css/bg-aurora.jpg" },
  { name: "Midnight dunes", file: "css/bg-midnight.jpg" }
];
if (typeof module !== "undefined") module.exports = { NAME: NAME, APPS: APPS, RAIL: RAIL, BACKGROUNDS: BACKGROUNDS };
