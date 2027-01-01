#!/usr/bin/env bash
# Better Nachtbahn installer for Linux (unofficial). Puts Better Nachtbahn into the copy of NACHTBAHN that you own.
#   bash install.sh [folder of the game]
# What it does, all of it inside the folder of the game: puts the mod into resources/app, renames the game's app.asar to game.asar next to it,
# and changes one byte in nachtbahn-bin, Electron's switch "load only app.asar". uninstall.sh undoes all of it.
# It never needs root, never brings the game along and never touches your pass. pin.json says which version of the mod and of the game belong together.
set -euo pipefail
export LC_ALL=C

RAW=https://raw.githubusercontent.com/Johotherealsudo/better-nachtbahn-linux/main
MARK=dL7pKGdnNz796PbbjQWNKmHXBZaB9tsX # stands in front of Electron's switches, see electronjs.org/docs/latest/tutorial/fuses
GAME= WORK= NEW= HERE= ARGS=("$@")

say() { printf '%s\n' "$*"; }
fail() { say "Not installed: $*" >&2; exit 1; }
field() { sed -n "s/^ *\"$1\": *\"\([^\"]*\)\",\{0,1\}\$/\1/p" "$WORK/pin.json"; }
load() { curl -fsSL --proto '=https' --retry 2 --connect-timeout 20 --max-time 300 "$1" -o "$2" || fail "could not download $1"; }
own() { if [ -n "$HERE" ]; then cp -- "$HERE/$1" "$2"; else load "$RAW/$1" "$2"; fi; }
sum() { sha256sum | cut -d' ' -f1; }

is_game() { [ -f "$1/nachtbahn-bin" ] && { [ -f "$1/resources/app.asar" ] || [ -f "$1/resources/game.asar" ]; }; }
running() {
  local p
  for p in /proc/[0-9]*/exe; do if [ "$p" -ef "$1/nachtbahn-bin" ]; then return 0; fi; done
  return 1
}

# the folder that was named, else the itch app, else a ZIP that was unpacked in one of the usual places, the newest first
find_game() {
  local want=${1:-${NACHTBAHN_PATH:-}} d f found='' windows='' packed='' places=()
  if [ -n "$want" ]; then
    is_game "$want" || fail "$want is not the folder of the Linux version of NACHTBAHN (nachtbahn-bin and resources/app.asar are in it)"
    GAME=$(readlink -f -- "$want")
    return
  fi
  for d in "${XDG_CONFIG_HOME:-$HOME/.config}/itch/apps" "$(xdg-user-dir DOWNLOAD 2>/dev/null || true)" "$(xdg-user-dir DESKTOP 2>/dev/null || true)" \
    "$HOME/Downloads" "$HOME/Desktop" "$HOME/Documents" "$HOME/Games" "$HOME/games" "$HOME/.local/share" "$HOME/Applications"; do
    # without a folder of its own xdg-user-dir answers with the whole home folder
    if [ -d "$d" ] && [ "${d%/}" != "${HOME%/}" ]; then places+=("$d"); fi
  done
  if [ ${#places[@]} -gt 0 ]; then
    while IFS= read -r -d '' f; do
      f=${f#* }
      case ${f##*/} in
        nachtbahn-bin) if [ -z "$found" ] && is_game "${f%/*}"; then found=${f%/*}; fi ;;
        NACHTBAHN.exe) windows=${f%/*} ;;
        *) packed=$f ;;
      esac
    done < <(find "${places[@]}" -maxdepth 4 -type f \( -name nachtbahn-bin -o -name NACHTBAHN.exe -o -name 'nachtbahn*linux*.zip' \) -printf '%C@ %p\0' 2>/dev/null | sort -z -r -n)
  fi
  [ -n "$found" ] || [ -z "$packed" ] || fail "the game is still packed. Unpack $packed and run this again"
  [ -n "$found" ] || [ -z "$windows" ] || fail "$windows is the Windows version. This needs the Linux version, nachtbahn-linux.zip from the same page: https://motatodev.itch.io/nachtbahn"
  [ -n "$found" ] || fail 'NACHTBAHN was not found. Get it from https://motatodev.itch.io/nachtbahn, unpack the ZIP and name its folder: bash install.sh /path/to/the/game'
  GAME=$(readlink -f -- "$found")
}

# where the switches stand in the program: exactly one mark, layout 1, as many switches as expected
switches_at() {
  local at
  at=$(grep -aobF "$MARK" "$1" | cut -d: -f1) || true
  [[ $at =~ ^[0-9]+$ ]] || return 1
  [ "$(od -An -tu1 -j $((at + 32)) -N 2 "$1" | tr -s ' ')" = " 1 $2" ] || return 1
  echo $((at + 34))
}

finish() {
  local code=$? fd
  [ -z "$WORK" ] || rm -rf -- "$WORK"
  [ -z "$NEW" ] || rm -rf -- "$NEW"
  # started by the game's own update button: open the game again, whatever happened
  if [ -n "${NB_WAIT:-}" ] && [ -n "$GAME" ] && ! running "$GAME"; then
    (
      cd "$GAME"
      # files and connections the closed game left open must not reach the new one
      for fd in /proc/self/fd/*; do
        fd=${fd##*/}
        [ "$fd" -le 2 ] || eval "exec $fd>&-"
      done
      unset NB_WAIT NACHTBAHN_PATH LC_ALL
      [ -z "${NB_LC_ALL:-}" ] || export LC_ALL=$NB_LC_ALL
      setsid "$GAME/nachtbahn-bin" ${ARGS[@]+"${ARGS[@]}"} >/dev/null 2>&1 < /dev/null &
    )
  fi
  exit "$code"
}

main() {
  [ "$(id -u)" != 0 ] || fail 'run this as your normal user, not as root'
  local t i
  for t in curl tar gzip sha256sum find grep sed od dd; do command -v "$t" >/dev/null || fail "the program $t is missing on this PC"; done
  HERE=$(dirname -- "$(readlink -f -- "${BASH_SOURCE[0]:-/}")")
  [ -f "$HERE/pin.json" ] && [ -f "$HERE/linux/linux.cjs" ] || HERE=
  trap finish EXIT

  if [ -n "${NB_WAIT:-}" ]; then find_game; else find_game "${1:-}"; fi
  say "Game: $GAME"
  local res=$GAME/resources app=$GAME/resources/app bin=$GAME/nachtbahn-bin
  if [ -n "${NB_WAIT:-}" ]; then for i in $(seq 60); do running "$GAME" || break; sleep 0.5; done; fi
  ! running "$GAME" || fail 'NACHTBAHN is running. Close it and run this again'
  [ ! -e "$app" ] || [ -f "$app/linux.json" ] || fail "$app exists and is not from this mod"
  [ -w "$GAME" ] && [ -w "$res" ] && [ -w "$bin" ] || fail "the folder $GAME cannot be written to. Move the game into your home folder"

  # ---- is it the version of the game this was made for? ----
  WORK=$(mktemp -d)
  own pin.json "$WORK/pin.json"
  local v commit switches needs asar at now
  v=$(field version) commit=$(field plus_commit) switches=$(field switches) needs=$(field nachtbahn)
  [[ $v =~ ^[0-9.]+-[0-9]+$ && $commit =~ ^[0-9a-f]{40}$ && $switches =~ ^[01]{6,20}$ && $(field plus_sha256) =~ ^[0-9a-f]{64}$ ]] || fail 'pin.json is damaged'
  # after a newer ZIP was unpacked over the old folder both are there, and the new one counts
  asar=$res/app.asar
  [ -f "$asar" ] || asar=$res/game.asar
  [ "$(sum < "$asar")" = "$(field game_sha256)" ] || fail "this is not NACHTBAHN $needs, the version the mod $v was made for. Nothing was changed"
  at=$(switches_at "$bin" ${#switches}) || fail 'this version of nachtbahn-bin is not known. Nothing was changed'
  # compared as it was before any installation, so this also holds for a second one
  now=$({ head -c "$at" "$bin"; printf %s "$switches"; tail -c +$((at + ${#switches} + 1)) "$bin"; } | sum)
  [ "$now" = "$(field program_sha256)" ] || fail 'this version of nachtbahn-bin is not known. Nothing was changed'

  # ---- get the mod ----
  say "Better Nachtbahn $v for NACHTBAHN $needs"
  NEW=$res/app.new
  rm -rf -- "$NEW"
  mkdir "$NEW"
  if [ -n "${NB_MOD:-}" ]; then cp -- "$NB_MOD"/* "$NEW/"; else
    say 'Downloading the mod...'
    load "https://codeload.github.com/Johotherealsudo/better-nachtbahn/tar.gz/$commit" "$WORK/mod.tar.gz"
    tar -xzf "$WORK/mod.tar.gz" -C "$NEW" --strip-components 2 --wildcards '*/mod/*'
    [ "$(cd "$NEW" && sha256sum -- * | sum)" = "$(field plus_sha256)" ] || fail 'the download of the mod is not the expected one'
  fi
  # the parts for Windows make room for the ones for Linux
  rm -f -- "$NEW/spotify.ps1" "$NEW/update.ps1" "$NEW/hear.ps1"
  [ ! -f "$NEW/hear.cjs" ] || mv -- "$NEW/hear.cjs" "$NEW/hear-base.cjs"
  for t in linux.cjs update.cjs spotify.cjs hear.cjs; do own "linux/$t" "$NEW/$t"; done
  own uninstall.sh "$NEW/uninstall.sh"
  chmod 755 "$NEW/uninstall.sh"
  cp -- "$WORK/pin.json" "$NEW/linux.json"
  sed -i 's/"main": "main.cjs"/"main": "linux.cjs"/' "$NEW/package.json"
  sed -i 's/Windows does not answer/The desktop does not answer/; s/could not ask Windows about Spotify/could not ask the desktop about Spotify/' "$NEW/music.js"
  grep -q '"main": "linux.cjs"' "$NEW/package.json" && [ -s "$NEW/main.cjs" ] || fail 'the mod is not complete'

  # ---- put it in. In this order a first installation that breaks off leaves a game that starts ----
  rm -rf -- "$app"
  mv -- "$NEW" "$app"
  NEW=
  # switch 5: 1 = only app.asar is loaded, 0 = the folder app is looked for too
  printf 0 | dd of="$bin" bs=1 seek=$((at + 5)) conv=notrunc status=none || fail 'nachtbahn-bin could not be changed'
  # Electron takes app.asar before the folder app, so the game's file gets another name
  [ "$asar" != "$res/app.asar" ] || mv -f -- "$asar" "$res/game.asar"

  say 'Done. Start NACHTBAHN as always, the mod is in it.'
  printf 'To remove it: bash %q\n' "$app/uninstall.sh"
  if [ "$(cat /proc/sys/kernel/apparmor_restrict_unprivileged_userns 2>/dev/null || echo 0)" = 1 ] && ! grep -qsF "\"$bin\"" /etc/apparmor.d/*; then
    say "If the game does not start on this Ubuntu, with or without the mod: ubuntu.sh in this project gives it the permission that is missing."
  fi
}

main "$@"
