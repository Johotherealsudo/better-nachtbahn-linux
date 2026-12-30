# Better Nachtbahn for Arch Linux

[NACHTBAHN](https://motatodev.itch.io/nachtbahn) by MotatoDev with the [Better Nachtbahn](https://github.com/Johotherealsudo/better-nachtbahn) mod, running natively on Arch Linux. No Wine, no Proton. Unofficial, made for game version 1.6.1.

![Riding with a song on the phone](https://raw.githubusercontent.com/Johotherealsudo/better-nachtbahn/main/docs/ride.jpg)

## Install

You do not need the game first, the installer brings it. In a terminal, as your normal user (needs `git`):

```bash
git clone https://github.com/Johotherealsudo/better-nachtbahn-arch
bash better-nachtbahn-arch/install.sh
```

Then start **NACHTBAHN** from your app menu. The first time it downloads about 330 MB. If one of the packages `7zip`, `gtk3`, `nss` or `alsa-lib` is missing, pacman asks you before it installs it. Nothing else needs root.

Look at [install.sh](install.sh) before you run it, as with every script from the internet. You can delete the cloned folder afterwards.

## Uninstall

Right click on NACHTBAHN in the app menu, **Uninstall NACHTBAHN and the mod**, or:

```bash
~/.local/share/better-nachtbahn/game/uninstall.sh
```

Your scores and settings stay in `~/.config/nachtbahn`, the SoundCloud login is deleted.

## What you get

The same mod as on Windows: multiplayer, computer riders, speed feel, ride cam, skies, SoundCloud with an ad blocker, Spotify and the phone display. All of it is described [in the main project](https://github.com/Johotherealsudo/better-nachtbahn#what-you-get). It is the same multiplayer as on Windows, so both sides need the same mod version.

**Update the mod** in Settings, Game brings new versions of the mod and of the game. The game's own "Look for updates" does nothing here, because it knows only the Windows installer.

## Good to know

- Tested on an up-to-date Arch system that runs inside Windows (WSL), with an NVIDIA card: menu, riding, SoundCloud page, ad blocker, updating, uninstalling. Not yet tested: an Arch PC with its own desktop, AMD or Intel graphics, a real controller, and multiplayer between Linux and Windows. If something does not work, open an issue.
- Spotify needs the Spotify app on the same PC. The mod asks your desktop what is playing (MPRIS, like the media keys). It needs no Spotify login. Tested with a stand-in for the app, not with Spotify itself.
- The SoundCloud login is kept in your home folder without extra encryption. Everybody who can read your files can use it.
- Other systems with pacman may work too, but are not tested.

## How it works

The installer never runs a Windows program. It puts four things together and compares the first two with the checksums in [version.json](version.json):

1. [Electron](https://github.com/electron/electron), the program the game is made with, in its official Linux version.
2. The game's setup from [its developer's release page](https://github.com/motato2/nachtbahn-releases). It is unpacked, and only the game's package is kept. No file of the game is in this project.
3. The mod from its own project, at one fixed commit.
4. The files in [linux](linux), which replace the parts that need Windows: a function for the screen size, the update button and the Spotify part.

Work on it: `bun test`. To install your own copy with your changes: `NB_SOURCE=$PWD bash install.sh`.

## Licence

[MIT](LICENSE) for the files here. NACHTBAHN belongs to MotatoDev, SoundCloud to SoundCloud and Spotify to Spotify. None of them has anything to do with this mod.
