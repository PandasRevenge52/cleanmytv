// Pure logic, shared by the page and test/selfcheck.js. ES5-ish for Chromium 53.

function validateApps(apps) {
  if (!Array.isArray(apps) || apps.length === 0) throw new Error("APPS must be a non-empty array");
  var seen = {};
  apps.forEach(function (a, i) {
    if (!a || typeof a.title !== "string" || !a.title.trim()) throw new Error("APPS[" + i + "].title missing");
    if (typeof a.appId !== "string" || !/^[A-Za-z0-9._-]+$/.test(a.appId)) throw new Error("APPS[" + i + "].appId invalid");
    if (seen[a.appId]) throw new Error("APPS[" + i + "].appId duplicate: " + a.appId);
    seen[a.appId] = true;
  });
  return true;
}

// Call a luna service via webOSTV.js if it was bundled, else the raw PalmServiceBridge that webOSTV.js itself wraps.
// cb(err, reply) is called once.
function lunaCall(uri, method, params, env, cb) {
  var w = env.webOS || env.webOSTV;
  if (w && w.service && typeof w.service.request === "function") {
    w.service.request(uri, {
      method: method,
      parameters: params,
      onSuccess: function (r) { cb(null, r); },
      onFailure: function (e) { cb(new Error((e && e.errorText) || method + " failed")); }
    });
    return "webOS.service";
  }
  if (typeof env.PalmServiceBridge === "function") {
    var bridge = new env.PalmServiceBridge();
    // Hold the bridge until it answers: an unreferenced bridge can be garbage-collected and its reply lost.
    lunaCall.pending.push(bridge);
    bridge.onservicecallback = function (msg) {
      var k = lunaCall.pending.indexOf(bridge);
      if (k >= 0) lunaCall.pending.splice(k, 1);
      var r = {};
      try { r = JSON.parse(msg); } catch (e) { return cb(new Error("bad reply")); }
      if (r.returnValue === false) cb(new Error(r.errorText || method + " failed")); else cb(null, r);
    };
    bridge.call(uri + "/" + method, JSON.stringify(params));
    return "PalmServiceBridge";
  }
  cb(new Error("No webOS service API (not running on TV?)"));
  return "none";
}

lunaCall.pending = [];

// Same call, but made by root through the Homebrew Channel's exec service: for settings this app may not
// change itself (the TV refuses settingsservice picture writes from a non-system app). params must be plain
// JSON with no single quotes, since it is put inside '...' on a shell command line.
function rootLuna(uri, method, params, env, cb) {
  var json = JSON.stringify(params);
  if (json.indexOf("'") >= 0) return cb(new Error("bad params"));
  var cmd = "luna-send -n 1 -w 3000 " + uri + "/" + method + " '" + json + "'";
  return lunaCall("luna://org.webosbrew.hbchannel.service", "exec", { command: cmd }, env, function (err, r) {
    if (err) return cb(err);
    var out;
    try { out = JSON.parse(r.stdoutString); } catch (e) { return cb(new Error("no reply from " + method)); }
    if (out.returnValue === false) return cb(new Error(out.errorText || method + " failed"));
    cb(null, out);
  });
}

function launchApp(appId, env, cb) {
  return lunaCall("luna://com.webos.applicationManager", "launch", { id: appId }, env, function (err) { cb(err || null); });
}

// Backlight 0-100 in steps of 5.
function stepLevel(v, dir) {
  return Math.min(100, Math.max(0, Math.round(v / 5) * 5 + dir * 5));
}

// Focus is {zone: "bar"|"row", i}. Both horizontal; Up/Down switch zones and return to the item last
// focused there (barI, rowI).
function nav(f, key, barCount, rowCount, rowI, barI) {
  var n = f.zone === "row" ? rowCount : barCount;
  if (key === "right" && f.i < n - 1) return { zone: f.zone, i: f.i + 1 };
  if (key === "left" && f.i > 0) return { zone: f.zone, i: f.i - 1 };
  if (f.zone === "row" && key === "up" && barCount > 0) return { zone: "bar", i: Math.min(barI || 0, barCount - 1) };
  if (f.zone === "bar" && key === "down" && rowCount > 0) return { zone: "row", i: Math.min(rowI || 0, rowCount - 1) };
  return f;
}

// Row scroll offset that brings [left, left+width) into a view of viewW px with pad px spare, moving as little
// as possible (so a hovered pointer target stays under the pointer). maxX = furthest the row can slide.
function scrollFor(x, left, width, viewW, maxX, pad) {
  if (left - x < pad) x = left - pad;
  else if (left + width - x > viewW - pad) x = left + width - viewW + pad;
  return Math.min(Math.max(0, x), Math.max(0, maxX));
}

function greeting(d, name) {
  var h = d.getHours();
  var g = h < 5 ? "Good evening" : h < 12 ? "Good morning" : h < 18 ? "Good afternoon" : "Good evening";
  return name ? g + ", " + name : g;
}

// The home row as appIds: the saved list (unknown/duplicate ids dropped), else the pin: true defaults.
// All apps = the APPS entries that are installed (keeping their order and titles), then every other
// visible installed app by title. installed = applicationManager/listApps "apps". Adds each app's TV icon.
function mergeInstalled(curated, installed, selfId) {
  var have = {}, seen = {}, out = [];
  installed.forEach(function (a) { if (a && typeof a.id === "string") have[a.id] = a; });
  function iconOf(a) { return a.folderPath && a.icon && /^[\w./ -]+$/.test(a.icon) ? "file://" + a.folderPath + "/" + a.icon : ""; }
  curated.forEach(function (c) {
    var a = have[c.appId];
    if (!a || seen[c.appId]) return;
    seen[c.appId] = true;
    out.push({ title: c.title, appId: c.appId, pin: c.pin, icon: iconOf(a) });
  });
  installed.filter(function (a) {
    return a && a.visible === true && a.id !== selfId && !seen[a.id] && /^[A-Za-z0-9._-]+$/.test(a.id) &&
      typeof a.title === "string" && a.title.trim() !== "";
  }).sort(function (x, y) { return x.title.toLowerCase() < y.title.toLowerCase() ? -1 : 1; }).forEach(function (a) {
    if (seen[a.id]) return;
    seen[a.id] = true;
    out.push({ title: a.title, appId: a.id, icon: iconOf(a) });
  });
  return out;
}

function resolvePinned(stored, apps) {
  var known = {};
  apps.forEach(function (a) { known[a.appId] = true; });
  if (!Array.isArray(stored)) return apps.filter(function (a) { return a.pin; }).map(function (a) { return a.appId; });
  var out = [];
  stored.forEach(function (id) { if (known[id] === true && out.indexOf(id) < 0) out.push(id); });
  return out;
}

// "All apps" screen. s = {pinned: [ids], other: [ids], zone: "pinned"|"other", i, moving}.
// other: OK pins to the end of the row. pinned: OK picks up, Left/Right move it, Down removes it, OK drops.
function manageKey(s, key) {
  var p = s.pinned.slice(), o = s.other.slice(), zone = s.zone, i = s.i, moving = s.moving;
  var n = zone === "pinned" ? p.length : o.length, t;
  if (moving) {
    if (key === "left" && i > 0) { t = p[i]; p[i] = p[i - 1]; p[i - 1] = t; i--; }
    else if (key === "right" && i < p.length - 1) { t = p[i]; p[i] = p[i + 1]; p[i + 1] = t; i++; }
    else if (key === "down") {
      o.unshift(p.splice(i, 1)[0]); moving = false;
      if (p.length) i = Math.min(i, p.length - 1); else { zone = "other"; i = 0; }
    }
    else if (key === "ok") moving = false;
  }
  else if (key === "left" && i > 0) i--;
  else if (key === "right" && i < n - 1) i++;
  else if (key === "up" && zone === "other" && p.length) { zone = "pinned"; i = Math.min(i, p.length - 1); }
  else if (key === "down" && zone === "pinned" && o.length) { zone = "other"; i = Math.min(i, o.length - 1); }
  else if (key === "ok" && zone === "pinned") moving = true;
  else if (key === "ok") {
    p.push(o.splice(i, 1)[0]);
    if (o.length) i = Math.min(i, o.length - 1); else { zone = "pinned"; i = p.length - 1; }
  }
  return { pinned: p, other: o, zone: zone, i: i, moving: moving };
}

// "3:27 PM"
function formatTime(d) {
  var h = d.getHours() % 12 || 12, m = d.getMinutes();
  return h + ":" + (m < 10 ? "0" : "") + m + " " + (d.getHours() < 12 ? "AM" : "PM");
}

// Big letters on a tile in place of a logo: "Prime Video" -> "PV", "Disney+" -> "D+".
function monogram(title) {
  return title.split(" ").slice(0, 2).map(function (w) { return w.charAt(0) + (w.slice(-1) === "+" ? "+" : ""); }).join("");
}

if (typeof module !== "undefined") module.exports = { validateApps: validateApps, lunaCall: lunaCall, rootLuna: rootLuna, launchApp: launchApp, stepLevel: stepLevel, nav: nav, greeting: greeting, resolvePinned: resolvePinned, mergeInstalled: mergeInstalled, scrollFor: scrollFor, manageKey: manageKey, formatTime: formatTime, monogram: monogram };
