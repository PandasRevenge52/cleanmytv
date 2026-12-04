# cleanmytv

A clean, fast home screen for older LG webOS TVs, plus a few fixes that make a rooted LG TV nicer to live with:

- **A new home screen**: a clock, a greeting, your apps on a shelf of glass tiles and four backgrounds. It has a dark mode and a brightness slider. It has no ads and no "recommended" rows.
- **The Home button opens it** instead of LG's launcher.
- **Pressing Home closes the app you were in**, so it stops using memory in the background (older TVs only have 1 GB).
- **Software updates stay blocked**, so an LG update can't remove root and undo all of this.
- **LG's ads and tracking are blocked** for the whole TV. On newer TVs, YouTube can also play without ads (step 6b).

![The home screen](docs/screenshot.jpg)

On the TV, each tile shows the app's own icon from the TV (the screenshot was taken on a computer, so it shows initials instead).

> **Tested on:** LG 55UM7300PUA (2019, webOS 4.x, US). Other webOS 4 and 5 TVs should work the same way. Newer TVs may differ.
>
> **Your TV must be rooted first.** This guide does not root your TV. It starts after rooting.
>
> **Use at your own risk.** Changing system files on a rooted TV can go wrong. Every step below has an undo, and nothing here touches the TV's firmware.

---

## Contents

1. [What you need](#1-what-you-need)
2. [Turn on SSH and update blocking](#2-turn-on-ssh-and-update-blocking)
3. [Install the home screen](#3-install-the-home-screen)
4. [Make the Home button open it](#4-make-the-home-button-open-it)
5. [Block the update servers Homebrew misses](#5-block-the-update-servers-homebrew-misses)
6. [Block ads](#6-block-ads)
7. [Free up memory](#7-free-up-memory)
6. [Using it](#using-it)
7. [Customize it](#customize-it)
8. [Undo everything](#undo-everything)
9. [Troubleshooting](#troubleshooting)
10. [How it works](#how-it-works)

---

## 1. What you need

| What | Why | Where to get it |
|---|---|---|
| A **rooted** LG webOS TV with **Homebrew Channel** installed | Everything here needs root | Follow the rooting guide for your firmware at [webosbrew.org](https://www.webosbrew.org/) |
| A computer (Linux, macOS, or Windows with WSL) on the same Wi-Fi/network as the TV | To build the app and send files to the TV | |
| **Node.js** and LG's **webOS CLI** | Packs the app into an `.ipk` file the TV can install | Install Node.js from [nodejs.org](https://nodejs.org), then run `npm install -g @webos-tools/cli` |
| **This repo** | | `git clone https://github.com/PandasRevenge52/cleanmytv` and `cd cleanmytv` |
| Your **TV's IP address** | To connect to it | On the TV: Settings → All Settings → Connection → (Wi-Fi or Wired) → Advanced settings. It looks like `192.168.1.50` |

All commands below are typed into a terminal on **your computer**, inside the `cleanmytv` folder, unless they say **on the TV**.

First, save your TV's IP address so you don't have to keep typing it. Use your own number:

```sh
TV=192.168.1.50
```

(If you close the terminal, run that line again.)

---

## 2. Turn on SSH and update blocking

On the TV, open **Homebrew Channel** → **Settings** (gear icon, top right) and turn on:

- **SSH Server**: lets your computer log in to the TV.
- **Block system updates**: stops LG from updating the TV (which would remove root).

Restart the TV (unplug it for 10 seconds) so both settings take effect.

Check that you can log in:

```sh
ssh root@$TV
```

The first time, type `yes` to trust the TV. The default password is **`alpine`**. **Change it right away** while you're logged in, because anyone on your network can use the default:

```sh
passwd
```

Type `exit` to leave the TV's shell.

> Tip: to stop typing the password every time, copy your SSH key to the TV with `ssh-copy-id root@$TV`.

---

## 3. Install the home screen

**a) Pack the app** into an installer file (`.ipk`):

```sh
ares-package app -o . -e test
```

This creates `org.local.tvhome_0.1.0_all.ipk` in the folder.

**b) Copy it to the TV:**

```sh
scp -O org.local.tvhome_0.1.0_all.ipk root@$TV:/tmp/tvhome.ipk
```

(`-O` makes `scp` use the older copy method that the TV understands.)

**c) Install it** (this logs in and runs the installer on the TV):

```sh
ssh -t root@$TV "luna-send -i 'luna://com.webos.appInstallService/dev/install' '{\"id\":\"org.local.tvhome\",\"ipkUrl\":\"/tmp/tvhome.ipk\",\"subscribe\":true}'"
```

It prints a few lines of progress. When you see **`"statusValue": 30`** or the word **`installed`**, it's done. Press **Ctrl+C** to stop watching.

> Why `-t`? The TV's `luna-send` only prints its answers when it runs in a real terminal. Without `-t` it looks like nothing happened.

**d) Open it.** It's now in the TV's app list as **Home**. Or start it from your computer:

```sh
ssh root@$TV "luna-send -n 1 luna://com.webos.applicationManager/launch '{\"id\":\"org.local.tvhome\"}'"
```

**To update it later**, after changing files in `app/`: repeat steps a, b and c. Your saved settings (row order, dark mode, background) are kept.

---

## 4. Make the Home button open it

This uses **LG Input Hook**, a Homebrew app that can change what remote buttons do.

**a) Install LG Input Hook.** Open Homebrew Channel, find **LG Input Hook** in the app list and install it. **Don't turn on its "autostart" option** (see the warning below).

**b) Copy the three files to the TV:**

```sh
scp -O tv/homekey.sh root@$TV:/home/root/homekey.sh
ssh root@$TV "chmod 755 /home/root/homekey.sh && mkdir -p /home/root/.config/lginputhook"
scp -O tv/keybinds.json root@$TV:/home/root/.config/lginputhook/keybinds.json
scp -O tv/inputhook-remote-only root@$TV:/var/lib/webosbrew/init.d/inputhook-remote-only
ssh root@$TV "chmod 755 /var/lib/webosbrew/init.d/inputhook-remote-only && rm -f /var/lib/webosbrew/init.d/inputhook"
```

Then restart the TV (unplug for 10 seconds).

- `homekey.sh` runs when you press Home. It opens the new home screen, then closes the app you were in. It never closes Live TV, HDMI inputs or LG's own launcher.
- `keybinds.json` tells Input Hook: "when button **773** (Home) is pressed, run `homekey.sh` instead."
- `inputhook-remote-only` starts Input Hook at boot, but only inside the remote-control program (`lginput2`). The `rm` removes Input Hook's own autostart script if you had turned it on.

> ⚠️ **Why not Input Hook's own autostart?** It also hooks into `tvservice`, the program that handles video and sound. On the tested TV that made **YouTube and Netflix stop playing** (the video never loads, Netflix sticks at 20%), while everything else looked fine. The Home button only needs the remote's program.

> **If you already use Input Hook** for other buttons, don't overwrite your `keybinds.json`. Add the `"773": {...}` line from `tv/keybinds.json` into your own file instead.

Input Hook notices the change on its own. **Press Home on the remote** and the new home screen should open.

**Check it worked:** after pressing Home, this shows what happened:

```sh
ssh root@$TV "cat /tmp/homekey.log"
```

> ⚠️ **Don't** use Input Hook's built-in "launch app" option for the Home button. On the tested TV it froze and rebooted the TV. `homekey.sh` does the same thing safely in the background.

---

## 5. Block the update servers Homebrew misses

Homebrew Channel's **Block system updates** setting (step 2) blocks four LG update servers. The TV's updater knows two more: `nsu.lge.com` and `snu-dev.lge.com`. This step blocks those too.

```sh
scp -O tv/block-more-updates root@$TV:/var/lib/webosbrew/init.d/block-more-updates
ssh root@$TV "chmod 755 /var/lib/webosbrew/init.d/block-more-updates"
```

Restart the TV (unplug for 10 seconds). Homebrew Channel runs everything in `/var/lib/webosbrew/init.d/` when the TV starts.

**Check it worked.** This should show `127.0.0.1` lines that name `snu.lge.com`, `su.lge.com`, `nsu.lge.com` and `snu-dev.lge.com`:

```sh
ssh root@$TV "grep lge.com /etc/hosts"
```

The script only changes a temporary copy of the TV's hosts file in memory. It never edits the real system files.

> Extra safety: if your router can block domains (Pi-hole, AdGuard, or a router "block site" list), block `lge.com` update servers there too: `snu.lge.com`, `su.lge.com`, `nsu.lge.com`, `su-ssl.lge.com`, `su-dev.lge.com`, `snu-dev.lge.com`.

---

## 6. Block ads

There are two parts, because ads come from two places.

### a) LG's own ads and tracking

LG shows ads and "recommended" content in its menus, input banners and LG Channels. It also sends what you watch back to LG. `tv/block-ads` blocks about 200 LG ad and tracking servers, using the same in-memory hosts file trick as step 5.

```sh
scp -O tv/block-ads root@$TV:/var/lib/webosbrew/init.d/block-ads
ssh root@$TV "chmod 755 /var/lib/webosbrew/init.d/block-ads && /var/lib/webosbrew/init.d/block-ads"
```

The second command also runs it once right away, so you don't need to restart. After that it runs on its own at every startup.

**Check it worked.** This should print a number around 200:

```sh
ssh root@$TV "grep -c '^0.0.0.0' /etc/hosts"
```

The list only has LG's own servers. It does **not** block the LG Content Store, app sign-ins or any streaming app. (Some public LG blocklists also block Amazon's video servers, which breaks Prime Video. This one doesn't.) The domains come from [hugobatista/lg-tv-ad-block](https://github.com/hugobatista/lg-tv-ad-block).

### b) YouTube ads: YouTube AdFree (newer TVs only)

No server blocklist can stop YouTube ads, because YouTube sends ads from the same servers as the videos. The fix is **[YouTube AdFree](https://github.com/webosbrew/youtube-webos)**, the normal TV YouTube app with ads removed. You install it from Homebrew Channel.

> ⚠️ **Not recommended on the tested TV (2019, webOS 4, 1 GB RAM).** Version 0.5.3 froze the whole TV when a video was played ([known webOS 3/4 issue](https://github.com/webosbrew/youtube-webos/issues/501)). Version 0.4.1 froze it without even playing anything, probably because the TV ran out of memory. Both were removed and the official YouTube app was reinstalled. On newer TVs it works well for many people.

If you try it: **remove the official YouTube app first**, because AdFree uses the same app id (`youtube.leanback.v4`):

```sh
ssh -t root@$TV "luna-send -i 'luna://com.webos.appInstallService/remove' '{\"id\":\"youtube.leanback.v4\",\"subscribe\":true}'"
```

Then install **YouTube AdFree** from Homebrew Channel. Your YouTube tile on the home screen opens it automatically.

**To go back** (if it freezes): remove AdFree, using `dev/remove` instead of `remove` in the command above, then install YouTube again from the LG Content Store.

**Can't block:** ads in Netflix, Disney+, Peacock, Prime Video and similar apps are part of the video itself. Blocking them would break playback.

---

## 7. Free up memory

LG starts Netflix in the background every time the TV turns on, so it opens a few seconds faster. On a TV with 1 GB of memory, that's about 100 MB taken all the time, even if you never watch Netflix. `tv/free-memory` closes it 90 seconds after startup. Netflix still opens normally when you pick it.

```sh
scp -O tv/free-memory root@$TV:/var/lib/webosbrew/init.d/free-memory
ssh root@$TV "chmod 755 /var/lib/webosbrew/init.d/free-memory"
```

On the tested TV this freed about 55 MB of memory right away.

Also worth doing on the TV itself:
- **Settings → General → Quick Start+ → Off.** The TV then fully restarts each time you turn it on, which clears its memory. It takes a few seconds longer to turn on.
- **Settings → General → Live Plus → Off** (US). Stops the TV from analyzing what's on screen for LG.

---

## Using it

**With the arrow keys:**

| Button | What it does |
|---|---|
| ← → (or the wheel) | Move between apps |
| ↑ | Go to the buttons at the top |
| OK | Open the app or press the button |
| Back | Close a pop-up (All apps or brightness) |

**Top of the screen:**

- **Dark mode** (top left) switches between light and dark.
- 🖼 **Background** switches to the next of the four backgrounds.
- ☀ **Brightness** opens a slider for the TV's backlight. Use ← →, the wheel, or click on the bar. OK, Back or a click anywhere else closes it.
- The other icons open Homebrew Channel, HDMI 1, the web browser and Settings.

**All apps** (the **+** tile at the end of the row):

- Under **More apps**: press OK on an app to add it to your home row.
- Under **On your home screen**: press OK to pick an app up, ← → to move it, OK to drop it. Press ↓ to remove it from the row.

**With the Magic Remote pointer:** point at an app to select it and click to open it. The wheel moves along the row. In All apps, click an app on your home screen to pick it up, then click where it should go, or click **More apps** to remove it. **Done** closes All apps.

Your row, dark mode and background are saved on the TV and survive restarts.

---

## Customize it

Everything you'd want to change is in **`app/js/apps.js`**. Open it in any text editor. After a change, reinstall (step 3 a–c).

**Your name in the greeting:**

```js
var NAME = "Alex";   // shows "Good morning, Alex"
```

**Apps:** you don't need to add apps by hand. **All apps** lists every app installed on the TV, and an app you install later shows up there by itself. Apps you uninstall disappear.

`APPS` in `apps.js` only sets which apps come first, which start on the home row (`pin: true`), and their names. To list your TV's app ids:

```sh
ssh root@$TV "luna-send -n 1 luna://com.webos.applicationManager/listApps '{}'" | grep -oE '"(id|title)": ?"[^"]*"'
```

**Logos:** apps show their own icon from the TV, or their initials if it can't be loaded. To use a different logo, add an SVG under its title in `LOGOS` near the top of `app/js/main.js`. Only use logos you're allowed to use.

**Backgrounds:** put a 1920×1080 `.jpg` in `app/css/` and add it to `BACKGROUNDS` in `apps.js`. Use JPGs: older TVs are too slow for big SVG or blurred backgrounds.

**Test on your computer** before installing: open `app/index.html` in a browser (arrow keys and Enter work; launching apps doesn't). If you change any `.js` file, run `node app/test/selfcheck.js`. It should print `selfcheck OK`.

---

## Undo everything

Run any of these to undo one part:

| To undo | Run |
|---|---|
| Home button goes back to LG's launcher | `ssh root@$TV "echo '{}' > /home/root/.config/lginputhook/keybinds.json"` |
| Stop starting Input Hook at boot | `ssh root@$TV "rm /var/lib/webosbrew/init.d/inputhook-remote-only"`, then restart the TV |
| Stop closing Netflix at startup | `ssh root@$TV "rm /var/lib/webosbrew/init.d/free-memory"` |
| Stop blocking LG ads | `ssh root@$TV "rm /var/lib/webosbrew/init.d/block-ads"`, then restart the TV |
| Go back to the official YouTube app | See "To go back" in step 6b |
| Remove the extra update block | `ssh root@$TV "rm /var/lib/webosbrew/init.d/block-more-updates"`, then restart the TV |
| Uninstall the home screen | `ssh -t root@$TV "luna-send -i 'luna://com.webos.appInstallService/dev/remove' '{\"id\":\"org.local.tvhome\",\"subscribe\":true}'"` |
| Allow updates again | Turn off **Block system updates** in Homebrew Channel. ⚠️ An update will probably remove root. |

---

## Troubleshooting

**`ssh: connect to host ... Connection refused`**
SSH isn't on. Check Homebrew Channel → Settings → SSH Server, then restart the TV.

**`scp: ... sftp-server: not found` or `scp` hangs**
You left out `-O`. Use `scp -O ...`.

**The install command prints nothing**
You left out `-t` in `ssh -t`. Run it again with `-t`.

**`ares-package: command not found`**
Run `npm install -g @webos-tools/cli`. If it still isn't found, close and reopen the terminal.

**Pressing Home still opens LG's launcher**
- Check Input Hook's log: `ssh root@$TV "tail /tmp/lginput-hook-lginput2.log"`. It should say `InputHook initialized`.
- Check the file: `ssh root@$TV "cat /home/root/.config/lginputhook/keybinds.json"`
- Your remote's Home key might use a different code. Open the LG Input Hook app and press Home: it shows the code. Put that number in place of `773`.

**YouTube or Netflix won't play videos (menus load, video doesn't; Netflix stuck at 20%)**
Input Hook is probably hooked into `tvservice`. Check: `ssh root@$TV "ls /tmp/lginput-hook-*"`. If you see `lginput-hook-tvservice.log`, remove `/var/lib/webosbrew/init.d/inputhook`, set up `inputhook-remote-only` as in step 4, and restart the TV.

**Pressing Home restarts the TV or makes the remote stop working**
Undo the Home button (see [Undo everything](#undo-everything)). If you can't reach the TV over SSH, unplug it for 30 seconds and try again.

**The brightness slider says "error" or "no reply"**
The slider changes the backlight through Homebrew Channel's root service. Make sure Homebrew Channel is installed and that its root status says it's working.

**An app tile does nothing**
The app id is wrong or the app isn't installed. Look it up with the `listApps` command in [Customize it](#customize-it).

**The TV feels slow**
Unplug it for 30 seconds. Also try turning off **Quick Start+** (Settings → General) and **Live Plus** (Settings → General → Live Plus, US only). They keep apps running in the background.

---

## How it works

For the curious, and for anyone adapting this to another TV.

- **The home screen** (`app/`) is a normal webOS web app in plain HTML, CSS and JavaScript. It has no build step and no internet use. It's written for the TV's old browser engine (Chromium 53), so there are no modern JS or CSS features, no live blur, and only GPU-friendly animations. It's kept light for TVs with 1 GB of memory: no web fonts (it uses the TV's own font), and only the sliding app row gets its own GPU layer.
- **All apps** asks the TV for its installed apps (`applicationManager/listApps`) every time the home screen opens. It uses Homebrew Channel's root service if the app isn't allowed to ask directly.
- **Opening apps** uses the TV's built-in `PalmServiceBridge` to call `luna://com.webos.applicationManager/launch`.
- **Brightness:** the TV doesn't let an ordinary app change picture settings, so the app asks **Homebrew Channel's root `exec` service** to run `luna-send ... settingsservice/setSystemSettings` instead.
- **Install:** dev-mode installs (`ares-install`) need LG's Developer Mode app. Since the TV is rooted, we call the installer service (`appInstallService/dev/install`) directly over SSH.
- **Home button:** LG Input Hook, started by `inputhook-remote-only` inside the remote's program only, catches key 773 and runs `homekey.sh`. The script returns right away and does its work in the background, because Input Hook waits for the command, and the remote freezes while it waits. The script asks which app is in front, opens the home screen, then closes the old app a second later.
- **Ad block:** `block-ads` adds about 200 LG ad and tracking servers to that same in-memory hosts copy, pointing them at `0.0.0.0` (nowhere). The TV can't reach them, so ads and tracking quietly fail.
- **Update block:** when "Block system updates" is on, Homebrew Channel puts a temporary copy of `/etc/hosts` in front of the real one at startup, pointing LG's update servers at `127.0.0.1`. `block-more-updates` adds the two missing servers to that same copy.

### Files

```
app/                      the home screen app
  appinfo.json, icon.png  app id, name and icon for webOS
  index.html              page layout
  css/style.css           look and feel (light and dark colors are at the top)
  css/bg*.jpg             the four backgrounds
  js/apps.js              ← your settings: name, apps, shortcuts, backgrounds
  js/core.js              helpers: launching apps, navigation, greeting, All-apps editing
  js/main.js              builds the screen, handles the remote, clock and brightness
  test/selfcheck.js       quick tests: node app/test/selfcheck.js
tv/
  homekey.sh              runs when you press Home
  keybinds.json           tells LG Input Hook to run homekey.sh on Home
  inputhook-remote-only   starts Input Hook in the remote's program only (keeps video working)
  block-more-updates      blocks the two update servers Homebrew misses
  block-ads               blocks LG's ad and tracking servers
  free-memory             closes the Netflix that LG preloads at startup
docs/screenshot.jpg
```

## License

MIT. See [LICENSE](LICENSE). This project is not affiliated with LG Electronics.
