(function () {
  var KEYS = { 37: "left", 38: "up", 39: "right", 40: "down", 13: "ok" };
  var BACK = { 461: 1, 27: 1, 8: 1 }; // webOS Back, Esc, Backspace
  // 24px Material-style paths; inline so there are no image files to load.
  var ICONS = {
    apps:  "M4 4h4v4H4zm6 0h4v4h-4zm6 0h4v4h-4zM4 10h4v4H4zm6 0h4v4h-4zm6 0h4v4h-4zM4 16h4v4H4zm6 0h4v4h-4zm6 0h4v4h-4z",
    input: "M21 3H3c-1.1 0-2 .9-2 2v12c0 1.1.9 2 2 2h5v2h8v-2h5c1.1 0 2-.9 2-2V5c0-1.1-.9-2-2-2zm0 14H3V5h18v12z",
    globe: "M12 2a10 10 0 100 20 10 10 0 000-20zm6.9 6h-2.9a15.7 15.7 0 00-1.4-3.6A8 8 0 0118.9 8zM12 4c.8 1.2 1.5 2.5 1.9 4h-3.8c.4-1.5 1.1-2.8 1.9-4zM4.3 14a8.2 8.2 0 010-4h3.4a16 16 0 000 4H4.3zm.8 2h2.9c.3 1.3.8 2.5 1.4 3.6A8 8 0 015.1 16zM8 8H5.1a8 8 0 014.3-3.6C8.8 5.5 8.3 6.7 8 8zm4 12c-.8-1.2-1.5-2.5-1.9-4h3.8c-.4 1.5-1.1 2.8-1.9 4zm2.3-6H9.7a14.7 14.7 0 010-4h4.6a14.7 14.7 0 010 4zm.3 5.6c.6-1.1 1.1-2.3 1.4-3.6h2.9a8 8 0 01-4.3 3.6zm1.7-5.6a16 16 0 000-4h3.4a8.2 8.2 0 010 4h-3.4z",
    image: "M21 19V5a2 2 0 00-2-2H5a2 2 0 00-2 2v14a2 2 0 002 2h14a2 2 0 002-2zM8.5 13.5l2.5 3 3.5-4.5 4.5 6H5l3.5-4.5z",
    moon:  "M12.3 2a10 10 0 109.7 12.4A8 8 0 0112.3 2z",
    sun:   "M12 7a5 5 0 100 10 5 5 0 000-10zM11 1h2v3h-2zm0 19h2v3h-2zM1 11h3v2H1zm19 0h3v2h-3zM4.2 5.6l1.4-1.4 2.1 2.1-1.4 1.4zm12.1 12.1l1.4-1.4 2.1 2.1-1.4 1.4zM4.2 18.4l2.1-2.1 1.4 1.4-2.1 2.1zM16.3 6.3l2.1-2.1 1.4 1.4-2.1 2.1z",
    music: "M12 3v10.6A4 4 0 1014 17V7h4V3h-6z",
    cast:  "M1 18v3h3a3 3 0 00-3-3zm0-4v2a5 5 0 015 5h2a7 7 0 00-7-7zm0-4v2a9 9 0 019 9h2A11 11 0 001 10zm20-7H3a2 2 0 00-2 2v3h2V5h18v14h-7v2h7a2 2 0 002-2V5a2 2 0 00-2-2z",
    tv:    "M21 3H3a2 2 0 00-2 2v12a2 2 0 002 2h5v2h8v-2h5a2 2 0 002-2V5a2 2 0 00-2-2zm0 14H3V5h18v12zM9 8l7 3-7 3z",
    bright: "M20 8.69V4h-4.69L12 .69 8.69 4H4v4.69L.69 12 4 15.31V20h4.69L12 23.31 15.31 20H20v-4.69L23.31 12 20 8.69zM12 18V6c3.31 0 6 2.69 6 6s-2.69 6-6 6z",
    plus:  "M19 13h-6v6h-2v-6H5v-2h6V5h2v6h6v2z",
    gear:  "M19.4 13a7.5 7.5 0 000-2l2.1-1.6-2-3.5-2.5 1a7.6 7.6 0 00-1.7-1L15 3h-4l-.4 2.7c-.6.3-1.2.6-1.7 1l-2.5-1-2 3.5L6.6 11a7.5 7.5 0 000 2l-2.1 1.6 2 3.5 2.5-1c.5.4 1.1.7 1.7 1L11 21h4l.4-2.7c.6-.3 1.2-.6 1.7-1l2.5 1 2-3.5-2.2-1.8zM13 15.5a3.5 3.5 0 110-7 3.5 3.5 0 010 7z"
  };
  // Icons for built-in TV apps, keyed by app title. Every other app shows its own icon from the TV, or its first letters.
  // You can add your own SVG marks here; brand logos are left out of this public copy on purpose.
  function icon(name) { return '<svg viewBox="0 0 24 24" fill="#fff"><path d="' + ICONS[name] + '"/></svg>'; }
  var LOGOS = {
    "Live TV": icon("tv"), "Photo & Video": icon("image"), "Music": icon("music"),
    "Screen Share": icon("cast"), "AirPlay": icon("cast"), "Web Browser": icon("globe"),
    "Homebrew Channel": icon("apps")
  };
  var $ = function (id) { return document.getElementById(id); };
  var status = $("status"), row = $("row"), track = $("track"), bar = $("bar"), corner = $("corner"), last = $("last");
  var manage = $("manage"), mHint = $("m-hint"), mBox = { pinned: $("m-pinned"), other: $("m-other") };

  try { validateApps(APPS); validateApps(RAIL); } catch (e) { status.textContent = e.message; return; }

  // localStorage can throw or be missing; settings then just don't persist.
  function load(key, def) { try { var v = localStorage.getItem(key); return v === null ? def : JSON.parse(v); } catch (e) { return def; } }
  function save(key, v) { try { localStorage.setItem(key, JSON.stringify(v)); } catch (e) {} }

  var byId = {};
  APPS.forEach(function (a) { byId[a.appId] = a; });
  var pinned = resolvePinned(load("pinned", null), APPS);
  var dark = load("dark", false) === true;
  var bg = load("bg", 0);
  if (!(bg >= 0 && bg < BACKGROUNDS.length)) bg = 0;

  function svg(name) { return '<svg viewBox="0 0 24 24"><path d="' + ICONS[name] + '"/></svg>'; }

  function card(cls, app, logoHtml) {
    var c = document.createElement("div");
    c.className = cls;
    var logo = document.createElement("div");
    logo.className = "logo";
    if (logoHtml || LOGOS[app.title]) logo.innerHTML = logoHtml || LOGOS[app.title];
    else if (app.icon) {
      var img = document.createElement("img");
      img.onerror = function () { logo.textContent = monogram(app.title); }; // icon file unreadable: fall back to letters
      img.src = app.icon;
      logo.appendChild(img);
    } else logo.textContent = monogram(app.title);
    var label = document.createElement("div");
    label.className = "label";
    label.textContent = app.title;
    c.appendChild(logo);
    c.appendChild(label);
    return c;
  }

  // Top bar: dark-mode switch (top-left), background picker, then the RAIL shortcuts (top-right).
  var BAR = [{ title: "Light / dark mode", act: "dark" }, { title: "Change background", act: "bg", icon: "image" }, { title: "Brightness", act: "light", icon: "bright" }].concat(RAIL);
  var focus = { zone: "row", i: 0 }, rowI = 0, barI = 1, trackX = 0, hoverAfter = 0;
  var els = { bar: [], row: [] }, lists = { bar: BAR, row: [] };

  function hook(el, zone, i) {
    el.setAttribute("role", "button");
    // mouseover also fires for every child the pointer crosses: only act when focus really changes
    el.addEventListener("mouseover", function () {
      if (!manage.className && !lightOpen && Date.now() > hoverAfter && (focus.zone !== zone || focus.i !== i)) setFocus({ zone: zone, i: i });
    });
    el.addEventListener("click", function () { setFocus({ zone: zone, i: i }); activate(); });
  }
  BAR.forEach(function (item, i) {
    var el = document.createElement("div");
    el.className = item.act === "dark" ? "bar-item glass wide" : "bar-item glass";
    el.setAttribute("aria-label", item.title);
    if (item.act !== "dark") el.innerHTML = svg(ICONS[item.icon] ? item.icon : "apps");
    hook(el, "bar", i);
    (item.act === "dark" ? corner : bar).appendChild(el);
    els.bar.push(el);
  });

  function buildRow() {
    track.innerHTML = "";
    trackX = 0;
    track.style.transform = "";
    lists.row = pinned.map(function (id) { return byId[id]; }).concat([{ title: "All apps", act: "manage" }]);
    els.row = lists.row.map(function (app, i) {
      var el = document.createElement("div");
      el.className = "tile";
      el.setAttribute("aria-label", app.title);
      el.appendChild(card("card", app, app.act ? '<svg viewBox="0 0 24 24" fill="#fff"><path d="' + ICONS.plus + '"/></svg>' : null));
      hook(el, "row", i);
      track.appendChild(el);
      return el;
    });
  }

  function setFocus(f) {
    var old = els[focus.zone][focus.i];
    if (old) old.className = old.className.replace(" focused", "");
    focus = f;
    var el = els[f.zone][f.i];
    el.className += " focused";
    if (f.zone === "row") {
      rowI = f.i;
      // Slide the track (transform only), and only as far as needed to show the focused tile whole.
      var x = scrollFor(trackX, el.offsetLeft, el.offsetWidth, row.clientWidth, track.scrollWidth - row.clientWidth, 130); // 130 = the page margin
      if (x !== trackX) { trackX = x; track.style.transform = "translateX(" + -x + "px)"; }
    } else barI = f.i;
    status.textContent = f.zone === "bar" ? BAR[f.i].title : "";
  }

  function applyTheme() {
    document.body.className = dark ? "dark" : "";
    els.bar[0].innerHTML = svg(dark ? "sun" : "moon") + "<span>" + (dark ? "Light mode" : "Dark mode") + "</span>";
    document.body.style.backgroundImage = "url(" + BACKGROUNDS[bg].file + ")";
  }

  function showLast() {
    var t = load("lastUsed", null);
    if (typeof t !== "string") return;
    last.innerHTML = "Last used: <b></b>";
    last.lastChild.textContent = t;
    last.className = "show";
  }

  function activate() {
    var item = lists[focus.zone][focus.i];
    if (item.act === "dark") { dark = !dark; save("dark", dark); applyTheme(); return; }
    if (item.act === "bg") {
      bg = (bg + 1) % BACKGROUNDS.length; save("bg", bg); applyTheme();
      status.textContent = "Background: " + BACKGROUNDS[bg].name;
      return;
    }
    if (item.act === "manage") return openManage();
    if (item.act === "light") return lightOpen ? closeLight() : openLight();
    status.textContent = "Opening " + item.title + "...";
    launchApp(item.appId, window, function (err) {
      status.textContent = err ? item.title + ": " + err.message : "";
      if (!err && focus.zone === "row") { save("lastUsed", item.title); showLast(); }
    });
  }

  // Brightness: the TV backlight (picture setting, 0-100) via settingsservice. Writes are debounced.
  var SETTINGS = "luna://com.webos.settingsservice";
  var light = $("light"), lFill = $("l-fill"), lVal = $("l-val"), lTrack = $("l-track"), lHit = $("l-hit");
  var lightOpen = false, level = null, lightTimer = null;
  function showLevel() {
    lFill.style.transform = "scaleX(" + level / 100 + ")";
    lVal.textContent = level + "%";
  }
  function openLight() {
    lightOpen = true;
    light.className = "glass open";
    lVal.textContent = "...";
    var answered = false;
    setTimeout(function () { if (!answered && lightOpen) lVal.textContent = "no reply"; }, 5000);
    rootLuna(SETTINGS, "getSystemSettings", { category: "picture", keys: ["backlight"] }, window, function (err, r) {
      answered = true;
      var v = r && r.settings && parseInt(r.settings.backlight, 10);
      if (err || isNaN(v)) { lVal.textContent = "error"; status.textContent = "Brightness: " + (err ? err.message : "no reading"); return; }
      level = v;
      showLevel();
    });
  }
  function closeLight() { lightOpen = false; light.className = "glass"; }
  function setLevel(v) {
    level = v;
    showLevel();
    clearTimeout(lightTimer);
    lightTimer = setTimeout(function () {
      rootLuna(SETTINGS, "setSystemSettings", { category: "picture", settings: { backlight: level } }, window, function (err) {
        if (err) status.textContent = "Brightness: " + err.message;
      });
    }, 150);
  }
  lHit.addEventListener("click", function (e) { // tall hit area: a 12px bar is too thin to hit with a pointer
    var b = lTrack.getBoundingClientRect();
    if (level !== null) setLevel(Math.round(Math.min(1, Math.max(0, (e.clientX - b.left) / b.width)) * 20) * 5);
  });

  // All apps screen (state logic is manageKey in core.js)
  var ms = null, mEls = { pinned: [], other: [] };
  function openManage() {
    var other = APPS.filter(function (a) { return pinned.indexOf(a.appId) < 0; }).map(function (a) { return a.appId; });
    ms = { pinned: pinned.slice(), other: other, zone: pinned.length ? "pinned" : "other", i: 0, moving: false };
    renderManage();
    manage.className = "open";
  }
  function closeManage() {
    manage.className = "";
    ms = null;
    mBox.pinned.innerHTML = mBox.other.innerHTML = ""; // closed screen keeps no clickable tiles
    if (lateApps) { useInstalled(lateApps); lateApps = null; }
    buildRow();
    focus = { zone: "row", i: 0 };
    setFocus({ zone: "row", i: els.row.length - 1 });
  }
  function manageInput(key) {
    ms = manageKey(ms, key);
    pinned = ms.pinned;
    save("pinned", pinned);
    renderManage();
  }
  function renderManage() {
    ["pinned", "other"].forEach(function (zone) {
      var box = mBox[zone];
      box.innerHTML = "";
      if (!ms[zone].length) box.innerHTML = '<div class="m-empty">' + (zone === "pinned" ? "No apps on your home screen" : "Every app is on your home screen") + "</div>";
      mEls[zone] = ms[zone].map(function (id, i) {
        var on = ms.zone === zone && ms.i === i;
        var el = card("m-tile card" + (on ? (ms.moving ? " moving" : " focused") : ""), byId[id]);
        // Hover only moves the highlight (no rebuild: cheap on the TV)
        el.addEventListener("mouseover", function () {
          if (!ms || ms.moving || (ms.zone === zone && ms.i === i)) return;
          var old = mEls[ms.zone][ms.i];
          if (old) old.className = old.className.replace(" focused", "");
          ms.zone = zone; ms.i = i;
          el.className += " focused";
          showHint();
        });
        el.addEventListener("click", function () {
          if (!ms || (ms.moving && zone === "other")) return; // dropped on More apps: the box's click removes it
          if (ms.moving) while (ms.i !== i) ms = manageKey(ms, ms.i < i ? "right" : "left"); // pointer: place where clicked
          else { ms.zone = zone; ms.i = i; }
          manageInput("ok");
        });
        box.appendChild(el);
        return el;
      });
    });
    showHint();
  }
  function showHint() {
    mHint.textContent = ms.moving ? "Click where it goes (or ◀ ▶ and OK) · ▼ or More apps removes it"
      : ms.zone === "pinned" ? "OK: move or remove" : "OK: add to home screen";
  }
  mBox.other.addEventListener("click", function () { if (ms && ms.moving) manageInput("down"); });
  $("m-done").addEventListener("click", function () { if (ms) closeManage(); });

  // A Magic Remote pointer click also sends an OK keydown (order varies), so one press must act once:
  // OK waits briefly and is dropped if a click comes with it; the click's own handler does the work.
  var lastClick = 0, okTimer = null;
  document.addEventListener("click", function (e) {
    lastClick = Date.now(); clearTimeout(okTimer);
    if (lightOpen && !light.contains(e.target)) { closeLight(); e.stopPropagation(); } // a click outside only closes it
  }, true);

  // Magic Remote wheel: steps through the row, or changes brightness while the slider is open. One step per 150 ms
  // so a fast spin (or a PC trackpad's stream of events) doesn't fly past.
  var lastWheel = 0;
  document.addEventListener("wheel", function (e) {
    var now = Date.now();
    if (!e.deltaY || now - lastWheel < 150 || ms) return;
    lastWheel = now;
    var back = e.deltaY < 0;
    if (lightOpen) { if (level !== null) setLevel(stepLevel(level, back ? 1 : -1)); return; }
    hoverAfter = now + 400;
    setFocus(focus.zone === "row" ? nav(focus, back ? "left" : "right", BAR.length, els.row.length, rowI, barI) : { zone: "row", i: rowI });
  });

  function handleKey(key, code) {
    if (lightOpen) {
      if (key === "left" || key === "right") { if (level !== null) setLevel(stepLevel(level, key === "left" ? -1 : 1)); }
      else if (key || BACK[code]) closeLight();
      else return false;
    } else if (ms) {
      if (key) manageInput(key);
      else if (BACK[code]) { if (ms.moving) manageInput("ok"); else closeManage(); }
      else return false;
    } else if (key === "ok") activate();
    else if (key) { hoverAfter = Date.now() + 400; setFocus(nav(focus, key, BAR.length, els.row.length, rowI, barI)); }
    else return false; // Back etc. on the home screen is left to the system
    return true;
  }

  document.addEventListener("keydown", function (e) {
    var key = KEYS[e.keyCode];
    if (key === "ok") {
      e.preventDefault();
      if (Date.now() - lastClick < 400) return;
      clearTimeout(okTimer);
      okTimer = setTimeout(function () { handleKey("ok", 13); }, 120);
      return;
    }
    if (handleKey(key, e.keyCode)) e.preventDefault();
  });

  buildRow();
  applyTheme();
  setFocus(focus);
  showLast();

  // Swap the APPS list for what is really installed, so new apps show up in All apps and removed ones vanish.
  // Asked directly first, then through Homebrew Channel's root service if this app isn't allowed to.
  var CURATED = APPS, lateApps = null;
  function useInstalled(list) {
    APPS = mergeInstalled(CURATED, list, "org.local.tvhome");
    byId = {};
    APPS.forEach(function (a) { byId[a.appId] = a; });
    pinned = resolvePinned(load("pinned", null), APPS);
  }
  function gotInstalled(list) {
    if (!Array.isArray(list) || !list.length) return;
    if (ms) { lateApps = list; return; } // All apps is open: apply when it closes
    useInstalled(list);
    buildRow();
    setFocus(focus.zone === "row" ? { zone: "row", i: Math.min(focus.i, els.row.length - 1) } : focus);
  }
  var AM = "luna://com.webos.applicationManager";
  lunaCall(AM, "listApps", {}, window, function (err, r) {
    if (!err && r && r.apps) return gotInstalled(r.apps);
    rootLuna(AM, "listApps", {}, window, function (err2, r2) { if (!err2 && r2) gotInstalled(r2.apps); });
  });

  // Analog dial: 12 ticks, the 12/3/6/9 ones longer.
  var dial = $("dial");
  for (var k = 0; k < 12; k++) {
    var t = document.createElement("div");
    t.className = k % 3 ? "tick" : "tick major";
    t.style.transform = "rotate(" + k * 30 + "deg)";
    dial.insertBefore(t, dial.firstChild);
  }
  var hh = $("hh"), mh = $("mh"), clock = $("clock"), date = $("date"), greet = $("greet");
  var DAYS = ["Sunday", "Monday", "Tuesday", "Wednesday", "Thursday", "Friday", "Saturday"];
  var MONTHS = ["January", "February", "March", "April", "May", "June", "July", "August", "September", "October", "November", "December"];
  function tick() {
    var d = new Date(), m = d.getMinutes() + d.getSeconds() / 60;
    hh.style.transform = "rotate(" + ((d.getHours() % 12) * 30 + m / 2) + "deg)";
    mh.style.transform = "rotate(" + m * 6 + "deg)";
    clock.textContent = formatTime(d);
    date.textContent = DAYS[d.getDay()] + " " + d.getDate() + " " + MONTHS[d.getMonth()];
    greet.textContent = greeting(d, NAME);
  }
  tick();
  setInterval(tick, 10000); // 10 s is plenty for an h:mm clock and keeps wakeups low
})();
