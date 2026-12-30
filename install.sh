#!/usr/bin/env bash
# Better Nachtbahn installer for Linux: Arch, Debian, Ubuntu, Fedora, openSUSE and their relatives. Puts NACHTBAHN and the mod into your home folder.
# The game comes from MotatoDev's own release page, Electron from its own, the mod from its GitHub page. Every download is checked before it is used.
# Root is needed only when a package is missing, and on Ubuntu for one permission file. Both are shown and asked for first.
set -euo pipefail

RAW=${NB_RAW:-https://raw.githubusercontent.com/Johotherealsudo/better-nachtbahn-linux/main}
ROOT=${NB_HOME:-${XDG_DATA_HOME:-$HOME/.local/share}/better-nachtbahn}
APPS=${XDG_DATA_HOME:-$HOME/.local/share}/applications
GAME=$ROOT/game
WORK=

say() { printf '%s\n' "$*"; }
fail() { say "Not installed: $*" >&2; exit 1; }
field() { sed -n "s/^ *\"$1\": *\"\{0,1\}\([^\",]*\)\"\{0,1\},\{0,1\}\$/\1/p" "$WORK/version.json"; }
load() { curl -fL --proto '=https' --retry 2 --connect-timeout 20 "$3" -o "$2" "$1" || fail "could not download $1"; }
own() { if [ -n "${NB_SOURCE:-}" ]; then cp "$NB_SOURCE/$1" "$2"; else load "$RAW/$1" "$2" -sS; fi; }
check() { echo "$2  $3" | "$1" -c --status - || fail "the download $(basename "$3") is not the expected file"; }

# what the game needs and where each system keeps it
SEVENZIP=
tools() {
  local t
  SEVENZIP=
  for t in 7z 7zz 7za; do if command -v "$t" >/dev/null; then SEVENZIP=$t; break; fi; done
}
missing() {
  local t libs
  tools
  [ -n "$SEVENZIP" ] || echo 7z
  for t in curl tar pgrep setsid; do command -v "$t" >/dev/null || echo "$t"; done
  libs=$(PATH=$PATH:/sbin:/usr/sbin ldconfig -p 2>/dev/null || true)
  for t in libgtk-3.so.0 libnss3.so libasound.so.2 libgbm.so.1; do
    case $libs in *"$t (libc6,x86-64"*) ;; *) echo "$t" ;; esac
  done
}
# the first of these names that this Debian or Ubuntu knows
known() {
  local p
  for p in "$@"; do if [ -n "$(apt-cache madison "$p" 2>/dev/null)" ]; then echo "$p"; return; fi; done
  echo "$1"
}
packages() {
  local m=$1 x
  shift
  for x in "$@"; do
    case $m:$x in
      pacman:7z) echo 7zip ;;
      pacman:pgrep) echo procps-ng ;;
      pacman:setsid) echo util-linux ;;
      pacman:libgtk*) echo gtk3 ;;
      pacman:libnss*) echo nss ;;
      pacman:libasound*) echo alsa-lib ;;
      pacman:libgbm*) echo mesa ;;
      apt-get:7z) known 7zip p7zip-full ;;
      apt-get:pgrep) echo procps ;;
      apt-get:setsid) echo util-linux ;;
      apt-get:libgtk*) known libgtk-3-0t64 libgtk-3-0 ;;
      apt-get:libnss*) echo libnss3 ;;
      apt-get:libasound*) known libasound2t64 libasound2 ;;
      apt-get:libgbm*) echo libgbm1 ;;
      # Fedora and openSUSE find a package by the file or library in it
      *:lib*) echo "$x()(64bit)" ;;
      *) echo "/usr/bin/$x" ;;
    esac
  done
}
add_missing() {
  local need list manager= m
  need=$(missing)
  [ -n "$need" ] || return 0
  say "Missing on this PC: ${need//$'\n'/, }"
  [ -z "${NB_WAIT:-}" ] || fail 'something is missing. Run the install command again in a terminal'
  if [ ! -e /run/ostree-booted ]; then
    for m in pacman apt-get dnf zypper; do if command -v "$m" >/dev/null; then manager=$m; break; fi; done
  fi
  [ -n "$manager" ] || fail 'please install the missing parts with your package manager and run this again'
  [ "$manager" != apt-get ] || { say 'Reading the package lists...'; sudo apt-get update -qq < /dev/tty || fail 'the package lists could not be read'; }
  # shellcheck disable=SC2086
  mapfile -t list < <(packages "$manager" $need)
  say "Installing: ${list[*]}"
  case $manager in
    pacman) sudo pacman -S --needed "${list[@]}" < /dev/tty ;;
    apt-get) sudo apt-get install --no-install-recommends "${list[@]}" < /dev/tty ;;
    dnf) sudo dnf install "${list[@]}" < /dev/tty ;;
    zypper) sudo zypper install "${list[@]}" < /dev/tty ;;
  esac || fail 'the packages were not installed'
  need=$(missing)
  [ -z "$need" ] || fail "still missing: ${need//$'\n'/, }"
}
# Ubuntu forbids programs in the home folder the locked room (sandbox) in which Electron opens web pages. Switching the room off would be
# unsafe, so the game gets the permission instead, for this one program only.
allow_sandbox() {
  local file=/etc/apparmor.d/better-nachtbahn-$(id -u)
  [ "$(cat /proc/sys/kernel/apparmor_restrict_unprivileged_userns 2>/dev/null || echo 0)" = 1 ] || return 0
  if grep -qsF "\"$GAME/nachtbahn\"" "$file"; then return 0; fi
  [[ $GAME =~ ^[A-Za-z0-9/._-]+$ ]] || fail "the folder $GAME has characters that the permission file cannot hold"
  [ -z "${NB_WAIT:-}" ] || fail 'a permission is missing. Run the install command again in a terminal'
  say "Ubuntu needs a permission file so the game may start: $file"
  say 'It allows only this game to build its own sandbox. Uninstalling removes it again.'
  printf 'abi <abi/4.0>,\ninclude <tunables/global>\nprofile better-nachtbahn-%s "%s" flags=(unconfined) {\n  userns,\n}\n' "$(id -u)" "$GAME/nachtbahn" > "$WORK/apparmor"
  sudo install -m 644 -o root -g root "$WORK/apparmor" "$file" < /dev/tty && sudo apparmor_parser -r "$file" || fail 'the permission was not given'
}

finish() {
  local code=$?
  [ -z "$WORK" ] || rm -rf -- "$WORK"
  # started by the game's own update button: open the game again, whatever happened
  if [ -n "${NB_WAIT:-}" ] && [ -x "$GAME/nachtbahn" ]; then
    (
      cd "$HOME"
      # files and connections the closed game left open must not reach the new one
      for fd in /proc/self/fd/*; do
        fd=${fd##*/}
        [ "$fd" -le 2 ] || eval "exec $fd>&-"
      done
      unset NB_WAIT NB_HOME
      setsid "$GAME/nachtbahn" "$@" >/dev/null 2>&1 < /dev/null &
    )
  fi
  exit "$code"
}

main() {
  [ "$(id -u)" != 0 ] || fail 'run this as your normal user, not as root'
  [ "$(uname -m)" = x86_64 ] || fail 'the game needs a 64-bit PC (x86_64)'
  case $ROOT in /*/*) ;; *) fail "strange folder: $ROOT" ;; esac
  trap 'finish "$@"' EXIT

  local i
  if [ -n "${NB_WAIT:-}" ]; then
    for i in $(seq 60); do kill -0 "$NB_WAIT" 2>/dev/null || break; sleep 0.5; done
  fi

  add_missing
  tools
  if pgrep -u "$(id -u)" -f "^$GAME/nachtbahn" >/dev/null 2>&1; then fail 'NACHTBAHN is running. Close it and run this again'; fi

  mkdir -p "$ROOT"
  WORK=$(mktemp -d "$ROOT/work.XXXXXX")
  own version.json "$WORK/version.json"
  local v electron commit asar new=$WORK/game
  v=$(field version) electron=$(field electron) commit=$(field mod_commit) asar=$(field asar_sha256)
  [[ $v =~ ^[0-9.]+(-[0-9]+)?$ && $electron =~ ^[0-9.]+$ && $commit =~ ^[0-9a-f]{40}$ && $asar =~ ^[0-9a-f]{64}$ ]] || fail 'version.json is damaged'
  say "Better Nachtbahn $v for NACHTBAHN $(field nachtbahn)"
  mkdir "$new"

  if [ "$(cat "$GAME/electron.txt" 2>/dev/null)" = "$electron" ]; then
    cp -a "$GAME/." "$new/"
    rm -rf -- "$new/resources/app"
  else
    say 'Downloading Electron, the program the game runs in (about 120 MB)...'
    load "https://github.com/electron/electron/releases/download/v$electron/electron-v$electron-linux-x64.zip" "$WORK/electron.zip" -#
    check sha256sum "$(field electron_sha256)" "$WORK/electron.zip"
    "$SEVENZIP" x -y -bso0 -bsp0 -o"$new" "$WORK/electron.zip" || fail 'Electron could not be unpacked'
    mv "$new/electron" "$new/nachtbahn"
    chmod 755 "$new/nachtbahn" "$new/chrome_crashpad_handler" "$new/chrome-sandbox"
    rm -f "$new/resources/default_app.asar"
    echo "$electron" > "$new/electron.txt"
  fi

  if ! echo "$asar  $GAME/resources/game.asar" | sha256sum -c --status - 2>/dev/null; then
    say 'Downloading NACHTBAHN from its developer (about 200 MB)...'
    load "https://github.com/motato2/nachtbahn-releases/releases/download/v$(field nachtbahn)/NachtbahnSetup.exe" "$WORK/setup.exe" -#
    check sha512sum "$(field setup_sha512)" "$WORK/setup.exe"
    # the Windows installer is only unpacked, never run
    "$SEVENZIP" e -y -bso0 -bsp0 -o"$WORK" "$WORK/setup.exe" '$PLUGINSDIR/app-64.7z' || fail 'the game could not be unpacked'
    "$SEVENZIP" e -y -bso0 -bsp0 -o"$WORK" "$WORK/app-64.7z" resources/app.asar || fail 'the game could not be unpacked'
    check sha256sum "$asar" "$WORK/app.asar"
    mv -f "$WORK/app.asar" "$new/resources/game.asar"
  fi

  say 'Downloading the mod...'
  if [ -n "${NB_MOD:-}" ]; then cp -r "$NB_MOD" "$WORK/mod"; else
    load "https://codeload.github.com/Johotherealsudo/better-nachtbahn/tar.gz/$commit" "$WORK/mod.tar.gz" -sS
    mkdir "$WORK/mod"
    tar -xzf "$WORK/mod.tar.gz" -C "$WORK/mod" --strip-components 2 --wildcards '*/mod/*'
  fi
  local app=$new/resources/app f
  mv "$WORK/mod" "$app"
  rm -f "$app/spotify.ps1" "$app/update.ps1"
  for f in linux.cjs update.cjs spotify.cjs; do own "linux/$f" "$app/$f"; done
  cp "$WORK/version.json" "$app/linux.json"
  sed -i 's/"main": "main.cjs"/"main": "linux.cjs"/' "$app/package.json"
  sed -i "s/Windows does not answer/The desktop does not answer/; s/could not ask Windows about Spotify/could not ask the desktop about Spotify/" "$app/music.js"
  grep -q '"main": "linux.cjs"' "$app/package.json" && [ -s "$app/main.cjs" ] || fail 'the mod is not complete'
  f=$(ldd "$new/nachtbahn" 2>/dev/null | sed -n 's/^[[:space:]]*\([^ ]*\) => not found.*/\1/p' | sort -u | tr '\n' ' ')
  [ -z "$f" ] || fail "these libraries are missing on this PC: $f"
  # the picture for the app menu comes out of the game itself
  ELECTRON_RUN_AS_NODE=1 "$new/nachtbahn" -e 'const fs = require("fs"), [from, to] = process.argv.slice(1); fs.writeFileSync(to, fs.readFileSync(from))' "$new/resources/game.asar/electron/icon.png" "$new/icon.png" || fail 'the game does not start on this PC'
  own uninstall.sh "$new/uninstall.sh"
  chmod +x "$new/uninstall.sh"

  allow_sandbox

  # everything is there: only now the old one makes room
  if [ -d "$GAME" ]; then mv "$GAME" "$WORK/old"; fi
  mv "$new" "$GAME" || { [ ! -d "$WORK/old" ] || mv "$WORK/old" "$GAME"; fail 'the new files could not be put in place'; }

  mkdir -p "$APPS"
  cat > "$APPS/better-nachtbahn.desktop" <<D
[Desktop Entry]
Type=Application
Name=NACHTBAHN
Comment=Motorbike game with the Better Nachtbahn mod
Exec="$GAME/nachtbahn"
Icon=$GAME/icon.png
Categories=Game;
StartupWMClass=better-nachtbahn
Actions=remove;

[Desktop Action remove]
Name=Uninstall NACHTBAHN and the mod
Exec="$GAME/uninstall.sh"
Terminal=true
D
  say 'Done. Start NACHTBAHN from your app menu, the mod is in it.'
  say "To remove it: $GAME/uninstall.sh"
}

main "$@"
