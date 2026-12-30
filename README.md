# Better Nachtbahn for Linux

[NACHTBAHN](https://motatodev.itch.io/nachtbahn) by MotatoDev with the [Better Nachtbahn](https://github.com/Johotherealsudo/better-nachtbahn) mod, running natively on Linux: Arch, Debian, Ubuntu, Fedora, openSUSE and systems made from them. No Wine, no Proton. Unofficial, made for game version 1.6.1.

![Riding with a song on the phone](https://raw.githubusercontent.com/Johotherealsudo/better-nachtbahn/main/docs/ride.jpg)

> **A hobby project, not an official Linux version.** It is for people who like to tinker. It stays on NACHTBAHN 1.6.1 and mod 2.8.0, comes without support, and may stop working at any time. The mod's main version is [the one for Windows](https://github.com/Johotherealsudo/better-nachtbahn). The current game, with its own Linux beta, is on [the developer's page](https://motatodev.itch.io/nachtbahn). It has a price there since 1.7.0; if you like the game, please get it there.

## Install

You do not need the game first, the installer brings it. In a terminal, as your normal user:

```bash
git clone https://github.com/Johotherealsudo/better-nachtbahn-linux
bash better-nachtbahn-linux/install.sh
```

Then start **NACHTBAHN** from your app menu. The first time it downloads about 330 MB. No `git` yet?

| System | Install git |
|---|---|
| Arch, Manjaro, EndeavourOS | `sudo pacman -S git` |
| Debian, Ubuntu, Mint, Pop!_OS | `sudo apt install git` |
| Fedora, Nobara | `sudo dnf install git` |
| openSUSE | `sudo zypper install git` |

Your password is needed for two things only, and the installer says so before:

- A missing part (7-Zip, GTK 3, NSS, ALSA, GBM). Your own package manager shows what it wants to install and asks you.
- On Ubuntu 24.04 and newer: a small permission file in `/etc/apparmor.d`. Ubuntu forbids programs in the home folder to build a sandbox, and the game does not start without one. The file allows it for this game only. Uninstalling removes it.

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

- Installed and opened up to the menu in fresh virtual machines without a graphics card: Ubuntu 24.04, Debian 13, Fedora 43 and openSUSE Tumbleweed. Relatives such as Mint, Pop!_OS, Nobara or Manjaro should behave the same, but are not tested.
- Ridden on an up-to-date Arch system that runs inside Windows (WSL), with an NVIDIA card: riding, SoundCloud page, ad blocker, updating, uninstalling. Not yet tested: a Linux PC with its own desktop, AMD or Intel graphics, a real controller, and multiplayer between Linux and Windows. If something does not work, open an issue.
- Spotify needs the Spotify app on the same PC. The mod asks your desktop what is playing (MPRIS, like the media keys). It needs no Spotify login. Tested with a stand-in for the app, not with Spotify itself.
- The SoundCloud login is kept in your home folder without extra encryption. Everybody who can read your files can use it.
- Systems with a fixed base (Bazzite, Silverblue, SteamOS): the installer names what is missing, and you add it the way your system wants it. Not tested. Alpine and NixOS will not work, they have no standard glibc setup.
- Needs a 64-bit PC (x86_64).

## How it works

The installer never runs a Windows program. It puts four things together and compares the first two with the checksums in [version.json](version.json):

1. [Electron](https://github.com/electron/electron), the program the game is made with, in its official Linux version.
2. The game's setup from [its developer's release page](https://github.com/motato2/nachtbahn-releases). It is unpacked, and only the game's package is kept. No file of the game is in this project.
3. The mod from its own project, at one fixed commit.
4. The files in [linux](linux), which replace the parts that need Windows: a function for the screen size, the update button and the Spotify part.

Work on it: `bun test`. To install your own copy with your changes: `NB_SOURCE=$PWD bash install.sh`.

## Licence

[MIT](LICENSE) for the files here. NACHTBAHN belongs to MotatoDev, SoundCloud to SoundCloud and Spotify to Spotify. None of them has anything to do with this mod.
