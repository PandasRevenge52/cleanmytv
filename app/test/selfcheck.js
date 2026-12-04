// Run: node test/selfcheck.js
var assert = require("assert");
var lists = require("../js/apps.js");
var APPS = lists.APPS;
var core = require("../js/core.js");

assert.ok(core.validateApps(APPS));
assert.ok(core.validateApps(lists.RAIL));
assert.throws(function () { core.validateApps([]); });
assert.throws(function () { core.validateApps([{ title: "A", appId: "x" }, { title: "B", appId: "x" }]); }, /duplicate/);
assert.throws(function () { core.validateApps([{ title: "", appId: "x" }]); }, /title/);
assert.throws(function () { core.validateApps([{ title: "A", appId: "bad id" }]); }, /appId/);

// launch via webOS.service.request
var got, res;
assert.strictEqual(core.launchApp("netflix", { webOS: { service: { request: function (uri, o) {
  got = [uri, o.method, o.parameters.id]; o.onSuccess({ returnValue: true });
} } } }, function (e) { res = e; }), "webOS.service");
assert.deepStrictEqual(got, ["luna://com.webos.applicationManager", "launch", "netflix"]);
assert.strictEqual(res, null);

// failure path reports errorText
core.launchApp("x", { webOSTV: { service: { request: function (u, o) { o.onFailure({ errorText: "nope" }); } } } }, function (e) { res = e; });
assert.strictEqual(res.message, "nope");

// fallback to PalmServiceBridge
function Bridge() {}
Bridge.prototype.call = function (uri, p) { got = [uri, p]; this.onservicecallback('{"returnValue":true}'); };
assert.strictEqual(core.launchApp("amazon", { PalmServiceBridge: Bridge }, function (e) { res = e; }), "PalmServiceBridge");
assert.deepStrictEqual(got, ["luna://com.webos.applicationManager/launch", '{"id":"amazon"}']);
assert.strictEqual(res, null);
Bridge.prototype.call = function () { this.onservicecallback('{"returnValue":false,"errorText":"denied"}'); };
core.launchApp("amazon", { PalmServiceBridge: Bridge }, function (e) { res = e; });
assert.strictEqual(res.message, "denied");

// generic call returns the reply (backlight read)
var reply;
core.lunaCall("luna://com.webos.settingsservice", "getSystemSettings", { category: "picture" }, { PalmServiceBridge: function () {
  this.call = function (uri) { got = uri; this.onservicecallback('{"returnValue":true,"settings":{"backlight":"80"}}'); };
} }, function (e, r) { res = e; reply = r; });
assert.strictEqual(got, "luna://com.webos.settingsservice/getSystemSettings");
assert.strictEqual(res, null);
assert.strictEqual(reply.settings.backlight, "80");
assert.strictEqual(core.lunaCall.pending.length, 0); // answered bridges are released
core.lunaCall("luna://x", "y", {}, { PalmServiceBridge: function () { this.call = function () {}; } }, function () {});
assert.strictEqual(core.lunaCall.pending.length, 1); // unanswered ones are held
core.lunaCall.pending.length = 0;
assert.strictEqual(core.stepLevel(50, 1), 55);
assert.strictEqual(core.stepLevel(100, 1), 100);
assert.strictEqual(core.stepLevel(0, -1), 0);
assert.strictEqual(core.stepLevel(47, -1), 40); // snaps to the 5-grid first

// root call through the Homebrew Channel: command built right, inner reply parsed, inner errors surfaced
var sent;
function HB(stdout) { return { PalmServiceBridge: function () {
  this.call = function (uri, p) { sent = [uri, JSON.parse(p).command]; this.onservicecallback(JSON.stringify({ returnValue: true, stdoutString: stdout })); };
} }; }
core.rootLuna("luna://com.webos.settingsservice", "setSystemSettings", { category: "picture", settings: { backlight: 40 } },
  HB('{"returnValue":true}\n'), function (e, r) { res = e; reply = r; });
assert.deepStrictEqual(sent, ["luna://org.webosbrew.hbchannel.service/exec",
  "luna-send -n 1 -w 3000 luna://com.webos.settingsservice/setSystemSettings '{\"category\":\"picture\",\"settings\":{\"backlight\":40}}'"]);
assert.strictEqual(res, null);
core.rootLuna("luna://s", "m", {}, HB('{"returnValue":false,"errorText":"nope"}'), function (e) { res = e; });
assert.strictEqual(res.message, "nope");
core.rootLuna("luna://s", "m", {}, HB(""), function (e) { res = e; });
assert.ok(/no reply/.test(res.message));
core.rootLuna("luna://s", "m", { a: "it's" }, HB(""), function (e) { res = e; });
assert.strictEqual(res.message, "bad params");

// no API at all
assert.strictEqual(core.launchApp("x", {}, function (e) { res = e; }), "none");
assert.ok(res instanceof Error);

// navigation: bar of 4 (top-right), row of 7
function n(zone, i, key, rowI, barI) { return core.nav({ zone: zone, i: i }, key, 4, 7, rowI, barI); }
assert.deepStrictEqual(n("row", 0, "right"), { zone: "row", i: 1 });
assert.deepStrictEqual(n("row", 6, "right"), { zone: "row", i: 6 });
assert.deepStrictEqual(n("row", 3, "left"), { zone: "row", i: 2 });
assert.deepStrictEqual(n("row", 0, "left"), { zone: "row", i: 0 });
assert.deepStrictEqual(n("row", 2, "down"), { zone: "row", i: 2 });
assert.deepStrictEqual(n("row", 5, "up"), { zone: "bar", i: 0 });
assert.deepStrictEqual(n("row", 5, "up", 0, 2), { zone: "bar", i: 2 });
assert.deepStrictEqual(n("bar", 0, "right"), { zone: "bar", i: 1 });
assert.deepStrictEqual(n("bar", 3, "right"), { zone: "bar", i: 3 });
assert.deepStrictEqual(n("bar", 0, "up"), { zone: "bar", i: 0 });
assert.deepStrictEqual(n("bar", 2, "down", 5), { zone: "row", i: 5 });
assert.deepStrictEqual(n("bar", 2, "down"), { zone: "row", i: 0 });
assert.deepStrictEqual(n("bar", 2, "down", 99), { zone: "row", i: 6 });
assert.deepStrictEqual(core.nav({ zone: "row", i: 0 }, "up", 0, 7), { zone: "row", i: 0 }); // empty bar

// default row = the pin: true apps, Homebrew reachable; catalog has extras for "All apps"
assert.deepStrictEqual(core.resolvePinned(null, APPS).map(function (id) { return APPS.filter(function (a) { return a.appId === id; })[0].title; }),
  ["YouTube", "Prime Video", "Netflix", "Peacock", "Disney+", "Paramount+", "Homebrew Channel"]);
assert.ok(APPS.length > 7);
assert.strictEqual(lists.RAIL.length, 4);
assert.ok(lists.BACKGROUNDS.length >= 4);
lists.BACKGROUNDS.forEach(function (b) { assert.ok(require("fs").existsSync(__dirname + "/../" + b.file), b.file); });
// saved row: order kept, unknown and duplicate ids dropped, empty allowed
assert.deepStrictEqual(core.resolvePinned(["netflix", "gone", "amazon", "netflix"], APPS), ["netflix", "amazon"]);
assert.deepStrictEqual(core.resolvePinned([], APPS), []);
assert.deepStrictEqual(core.resolvePinned(["toString"], APPS), []);

// row scrolling: view 1220, pad 60, tiles 354 apart
var sf = core.scrollFor;
assert.strictEqual(sf(0, 60, 320, 1220, 2000, 60), 0);        // first tile visible: no move
assert.strictEqual(sf(0, 768, 320, 1220, 2000, 60), 0);       // fully visible tile: no move
assert.strictEqual(sf(0, 1122, 320, 1220, 2000, 60), 282);    // partly off right: minimal slide
assert.strictEqual(sf(282, 414, 320, 1220, 2000, 60), 282);   // hovered tile after the slide stays put
assert.strictEqual(sf(500, 60, 320, 1220, 2000, 60), 0);      // back to start
assert.strictEqual(sf(0, 3000, 320, 1220, 500, 60), 500);     // never past the end
assert.strictEqual(sf(0, 1122, 320, 1220, -50, 60), 0);       // row narrower than view

// All apps screen
function M(p, o, zone, i, moving) { return { pinned: p, other: o, zone: zone, i: i, moving: !!moving }; }
var mk = core.manageKey;
assert.deepStrictEqual(mk(M(["a", "b"], ["c"], "pinned", 0), "right"), M(["a", "b"], ["c"], "pinned", 1));
assert.deepStrictEqual(mk(M(["a", "b"], ["c"], "pinned", 1), "down"), M(["a", "b"], ["c"], "other", 0));
assert.deepStrictEqual(mk(M(["a", "b"], ["c"], "other", 0), "up"), M(["a", "b"], ["c"], "pinned", 0));
assert.deepStrictEqual(mk(M(["a", "b"], ["c", "d"], "other", 1), "ok"), M(["a", "b", "d"], ["c"], "other", 0));   // pin
assert.deepStrictEqual(mk(M(["a"], ["c"], "other", 0), "ok"), M(["a", "c"], [], "pinned", 1));                 // last one pinned
assert.deepStrictEqual(mk(M(["a", "b", "c"], [], "pinned", 0), "ok"), M(["a", "b", "c"], [], "pinned", 0, true)); // pick up
assert.deepStrictEqual(mk(M(["a", "b", "c"], [], "pinned", 0, true), "right"), M(["b", "a", "c"], [], "pinned", 1, true));
assert.deepStrictEqual(mk(M(["a", "b", "c"], [], "pinned", 2, true), "right"), M(["a", "b", "c"], [], "pinned", 2, true));
assert.deepStrictEqual(mk(M(["a", "b", "c"], [], "pinned", 2, true), "left"), M(["a", "c", "b"], [], "pinned", 1, true));
assert.deepStrictEqual(mk(M(["a", "b", "c"], [], "pinned", 1, true), "ok"), M(["a", "b", "c"], [], "pinned", 1));  // drop
assert.deepStrictEqual(mk(M(["a", "b", "c"], ["x"], "pinned", 2, true), "down"), M(["a", "b"], ["c", "x"], "pinned", 1)); // remove
assert.deepStrictEqual(mk(M(["a"], [], "pinned", 0, true), "down"), M([], ["a"], "other", 0));                   // remove last
var orig = M(["a", "b"], [], "pinned", 0, true); mk(orig, "right");
assert.deepStrictEqual(orig.pinned, ["a", "b"]); // input not mutated

// 12-hour clock
assert.strictEqual(core.formatTime(new Date(2026, 0, 1, 0, 5)), "12:05 AM");
assert.strictEqual(core.formatTime(new Date(2026, 0, 1, 12, 0)), "12:00 PM");
assert.strictEqual(core.formatTime(new Date(2026, 0, 1, 15, 27)), "3:27 PM");
assert.strictEqual(core.formatTime(new Date(2026, 0, 1, 11, 59)), "11:59 AM");

assert.strictEqual(core.greeting(new Date(2026, 0, 1, 8, 0)), "Good morning");
assert.strictEqual(core.greeting(new Date(2026, 0, 1, 12, 0)), "Good afternoon");
assert.strictEqual(core.greeting(new Date(2026, 0, 1, 21, 0)), "Good evening");
assert.strictEqual(core.greeting(new Date(2026, 0, 1, 8, 0), "Alex"), "Good morning, Alex");
assert.strictEqual(core.monogram("Prime Video"), "PV");
assert.strictEqual(core.monogram("Disney+"), "D+");
assert.strictEqual(core.monogram("Homebrew Channel"), "HC");

// mergeInstalled: curated order kept, uninstalled dropped, other visible apps added by title, self/hidden skipped
(function () {
  var curated = [{ title: "Tube", appId: "yt", pin: true }, { title: "Gone", appId: "gone", pin: true }, { title: "Live", appId: "live" }];
  var inst = [
    { id: "zz", title: "zebra", visible: true, folderPath: "/apps/zz", icon: "icon.png" },
    { id: "live", title: "Live TV", visible: false },
    { id: "yt", title: "YouTube", visible: true, folderPath: "/apps/yt", icon: "img/i.png" },
    { id: "me", title: "Home", visible: true },
    { id: "sys", title: "Hidden", visible: false },
    { id: "bad id", title: "Bad", visible: true },
    { id: "ab", title: "Apple", visible: true, icon: "javascript:x" },
    { id: "zz", title: "zebra dup", visible: true }
  ];
  var m = core.mergeInstalled(curated, inst, "me");
  assert.deepStrictEqual(m.map(function (a) { return a.appId; }), ["yt", "live", "ab", "zz"]);
  assert.strictEqual(m[0].title, "Tube");
  assert.strictEqual(m[0].pin, true);
  assert.strictEqual(m[0].icon, "file:///apps/yt/img/i.png");
  assert.strictEqual(m[2].icon, "");
  assert.deepStrictEqual(core.resolvePinned(null, m), ["yt"]);
  assert.deepStrictEqual(core.resolvePinned(["gone", "zz", "yt"], m), ["zz", "yt"]);
  assert.deepStrictEqual(core.mergeInstalled(curated, [], "me"), []);
})();

console.log("selfcheck OK");
