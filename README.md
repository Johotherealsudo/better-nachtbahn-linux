# Better Nachtbahn for Linux

An unofficial mod for the Linux version of [NACHTBAHN](https://motatodev.itch.io/nachtbahn) by MotatoDev, made for version 1.8.1. It puts [Better Nachtbahn](https://github.com/Johotherealsudo/better-nachtbahn) 6.2.2 into the copy of the game that you own: speed feel, skies, outfits, computer riders, multiplayer, SoundCloud, Spotify, a browser on the phone and a voice assistant.

![Riding with a song on the phone](https://raw.githubusercontent.com/Johotherealsudo/better-nachtbahn/main/docs/ride.jpg)

> **A hobby project, not an official Linux version.** It is for people who like to tinker. It comes without support and may stop working at any time. The mod's main version is [the one for Windows](https://github.com/Johotherealsudo/better-nachtbahn). Its maker has no Linux PC, so please read [what was tested](#what-was-tested) first.

## Install

1. Get the game from [its own page](https://motatodev.itch.io/nachtbahn). It has a price there; who had it before 1.7.0 keeps it. Take **nachtbahn-linux.zip**, not the Windows version.
2. Unpack it, start it once without the mod and see that it runs. Then close it.
3. In a terminal, as your normal user:

```bash
git clone https://github.com/Johotherealsudo/better-nachtbahn-linux
bash better-nachtbahn-linux/install.sh
```

Then start NACHTBAHN as always. The mod is in it.

The installer looks for the game in the itch app, Downloads, Desktop, Documents, Games, Applications and `~/.local/share`. If it is somewhere else, name the folder: `bash better-nachtbahn-linux/install.sh /path/to/the/game`.

It never asks for your password and changes nothing outside of the folder of the game. It stops and says why when the game is missing, open or another version. Look at [install.sh](install.sh) before you run it, as with every script from the internet.

## Uninstall

Close the game, then:

```bash
bash better-nachtbahn-linux/uninstall.sh /path/to/the/game
```

The installer also prints a command that works without the cloned folder. The game is then the original again, byte for byte. Your scores, settings and your pass stay, the SoundCloud login is deleted.

## What is different from Windows

| Part | On Linux |
|---|---|
| Riding, speed feel, skies, outfits, computer riders, multiplayer | The same files as on Windows. Everybody in a ride needs the same mod version |
| SoundCloud, ad blocker | The same. If the game was started with `--no-sandbox`, SoundCloud stays off, because then a website would not be locked in |
| Spotify | The mod asks your desktop what is playing (MPRIS, like the media keys), with `busctl` from systemd. Without systemd there is no Spotify, everything else works |
| Voice assistant | The AI needs a graphics card that the browser engine of the game can use for it (WebGPU), and on Linux that is often switched off. Then only the fixed commands work, without spoken answers. In the list of microphones "The one of Windows" means the default one of your system |
| **F8** page in the game's window for mods | Works. On X11 it lies exactly over the game. On Wayland a program may not choose its place, so the page takes the whole screen |
| **Update the mod** | Looks at this project, not at the Windows one. So a new version may come later here, or not at all |
| The game's own **Look for updates** | Off while the mod is in. The mod fits one version of the game only, and the game would load a newer one into it. For a new version of the game unpack its new ZIP, then install the mod again when there is one for it |
| Uninstalling | The command above, there is no menu entry |
| Login of SoundCloud | Kept in your home folder without extra encryption. Everybody who can read your files can use it |

The mod leaves the locks of the game's window for mods as they are: no internet, no files, no login for mods.

## What was tested

In a virtual machine with Ubuntu 24.04 and no graphics card, on 31 December 2026, with 4.2.1 of the mod:

- Installing and uninstalling, with `nachtbahn-bin` and `app.asar` exactly as the developer published their checksums. After uninstalling, the folder was the same as before.
- The update in the running game against a pretend GitHub: the game closed, the new version went over the older one, and the game opened again. With a damaged download the old mod stayed.
- A folder with spaces and an umlaut in its name, and the permission for Ubuntu below.
- The game opens with the mod up to its first page, without errors. SoundCloud loads and its lists are read.
- The F8 page, the song in the locked window and its three buttons on X11 (Openbox), the F8 page on Wayland (Sway and GNOME's window manager). This was done with a small stand-in for the game's window for mods, and a stand-in for the Spotify app.

With 4.10.2, on a fresh Ubuntu 24.04 in the same kind of machine, on 1 January 2027: installing, the start up to the first page without errors, the drawing code of the lyrics is accepted by the graphics driver (software), and uninstalling (every file as before). The search for lyrics with a time for every word was tested there with 4.9.1. The new Lyrics page and the menu button in the game's window for mods were tested on Windows only.

With 5.0.0, on a fresh Ubuntu 24.04 in the same kind of machine, on 1 January 2027: installing, the start up to the first page without errors, and uninstalling (every file as before). **Listen along** hears the Spotify app through PipeWire or PulseAudio (it needs `pactl` and `parec`, on Ubuntu in the package `pulseaudio-utils`). This was tested with a stand-in for the Spotify app: only its sound was heard, not the sound of another program, and its place in the song was right within 0.05 seconds.

With 5.1.2 and NACHTBAHN 1.8.1, on a fresh Ubuntu 24.04 in the same kind of machine, on 1 January 2027: installing, the start up to the first page without errors, and uninstalling (every file as before).

With 5.2.0 and NACHTBAHN 1.8.1, in the same way, on 2 January 2027: installing, the start up to the first page without errors, the browser for the phone with Wikipedia and a YouTube film, and uninstalling (every file as before). The film was not seen on the phone during a ride, and its sound was not heard.

With 5.3.0 and NACHTBAHN 1.8.1, in the same way, on 2 January 2027: installing, the start up to the first page without errors, and uninstalling (every file as before). The tablet was not seen on Linux, because the machine has no pass for the ride. It was tested on Windows.

With 5.7.0 and NACHTBAHN 1.8.1, in the same way, on 2 January 2027: installing, the start up to the first page without errors, the picture of the lyrics for the phone, the files of the Hokkaido road, and uninstalling (every file as before). Hokkaido, the traffic there and the lyrics during a ride were not seen on Linux. They were tested on Windows.

With 5.8.0 and NACHTBAHN 1.8.1, in the same way, on 2 January 2027: installing, the start up to the first page without errors, the moving preview of the lyrics, and uninstalling (every file as before). The preview was not seen beside the real settings on Linux, because the machine has no pass. It was tested on Windows.

With 6.0.2 and NACHTBAHN 1.8.1, in the same way, on 2 January 2027: installing, the start up to the first page without errors, the files of the Hokkaido and Riviera roads, and uninstalling (every file as before). Riviera was not ridden on Linux, because the machine has no pass. It was tested on Windows.

With 6.2.2 and NACHTBAHN 1.8.1, in the same way, on 2 January 2027: installing, the start up to the first page without errors, the voice assistant with fixed commands (a German recording with engine noise instead of a microphone was written down correctly), and uninstalling (every file as before).

**Not tested:**

- **The AI of the voice assistant on Linux**, its spoken answers, a real microphone, the stats during a ride and uBlock Origin in the browser. They were tested on Windows, the microphone there with recordings only.
- **The speech models on Linux.** The mod offers them there, but no song was listened to with them.
- **The port at the router for multiplayer.** It was tested on Windows only.
- **The new parts since 4.2.1 on the road**: replay, Real light, cameras, mod presets, Lyrics on the road, and the new riders, bikes and wheelies seen from outside. They were tested on Windows with the same game data, checksum compared.
- **A ride.** The test system had no pass for the game, so nobody has seen the menu, the road or multiplayer with this version on Linux.
- The ZIP from itch.io as a whole. Only the two files above are known, not the program that starts them.
- A whole GNOME or KDE desktop, a real graphics card, a controller, the real Spotify app, a ride between Linux and Windows.
- Any system other than Ubuntu 24.04. The Steam Deck was not tried, and the Windows version through Wine or Proton is not supported.

If something does not work, open an issue. Maybe somebody finds the time.

## The game does not start on Ubuntu 24.04 or newer?

Ubuntu forbids programs in the home folder to build a sandbox, and the game does not start without one, with or without the mod. Started from a terminal it then complains about `chrome-sandbox`. This gives the game, and only the game, the permission:

```bash
bash better-nachtbahn-linux/ubuntu.sh /path/to/the/game
```

It shows the small file it adds in `/etc/apparmor.d` and asks for your password. `bash better-nachtbahn-linux/ubuntu.sh remove` takes it away again. Please do not start the game with `--no-sandbox` instead, that opens the lock for websites.

## You had the old version from here?

Until 2.8.0 this project installed game 1.6.1 with the older mod into `~/.local/share/better-nachtbahn`. It gets no new versions, and its update button no longer finds an answer. To remove it: `~/.local/share/better-nachtbahn/game/uninstall.sh`

## How it works

[pin.json](pin.json) is the one place that says which commit of the mod and which version of the game belong together, with their checksums. The installer compares all of them, then does three things in the folder of the game:

1. The mod goes into `resources/app`. Some files differ from Windows: [linux.cjs](linux/linux.cjs) starts first, [spotify.cjs](linux/spotify.cjs) and [update.cjs](linux/update.cjs) replace the ones for Windows, and two sentences in `music.js` say "desktop" instead of "Windows".
2. `resources/app.asar` gets the name `game.asar`. Its content is not changed.
3. One byte in `nachtbahn-bin` changes, one of [Electron's switches](https://www.electronjs.org/docs/latest/tutorial/fuses): the folder `app` may be loaded.

No file of the game is in this project, and the pass of the game is never touched.

Work on it: `bun test`. The installer takes the files next to it, so your changes count at once; `NB_MOD=/path/to/mod` takes your own copy of the mod. For a new version of the mod change `version`, `plus_commit` and `plus_sha256` in `pin.json` (`cd mod && LC_ALL=C sha256sum -- * | sha256sum`), for a new version of the game also `nachtbahn`, `game_sha256` and `program_sha256` from the developer's release page, and `switches`.

## Licence

[MIT](LICENSE) for the files here. NACHTBAHN belongs to MotatoDev, SoundCloud to SoundCloud and Spotify to Spotify. None of them has anything to do with this mod.
