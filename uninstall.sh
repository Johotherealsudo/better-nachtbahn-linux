#!/usr/bin/env bash
# Removes Better Nachtbahn and puts the game back exactly as it was. Lives in <game>/resources/app.
#   bash uninstall.sh [folder of the game]
# Your scores, settings and your pass stay. The SoundCloud login of the mod is deleted.
set -euo pipefail
export LC_ALL=C
MARK=dL7pKGdnNz796PbbjQWNKmHXBZaB9tsX

fail() { printf 'Not removed: %s\n' "$*" >&2; exit 1; }
field() { sed -n "s/^ *\"$1\": *\"\([^\"]*\)\",\{0,1\}\$/\1/p" "$2"; }

main() {
  local here game res app bin pin p at switches same=no
  here=$(dirname -- "$(readlink -f -- "${BASH_SOURCE[0]}")")
  if [ $# -gt 0 ]; then game=$(readlink -f -- "$1") || fail "there is no folder $1"; else game=$(dirname -- "$(dirname -- "$here")"); fi
  res=$game/resources app=$game/resources/app bin=$game/nachtbahn-bin pin=$game/resources/app/linux.json
  [ -f "$pin" ] && [ -f "$bin" ] || fail "$game has no installed mod. Name the folder of the game: bash uninstall.sh /path/to/the/game"
  for p in /proc/[0-9]*/exe; do if [ "$p" -ef "$bin" ]; then fail 'NACHTBAHN is running. Close it and try again'; fi; done
  [ -w "$bin" ] && [ -w "$res" ] || fail "the folder $game cannot be written to"
  switches=$(field switches "$pin")
  [[ $switches =~ ^[01]{6,20}$ ]] || fail 'the saved original values are damaged. Unpack the ZIP of the game again to get the original'

  # the game's package first: with it back in its place the game starts without the mod, whatever happens next
  [ -f "$res/app.asar" ] || [ -f "$res/game.asar" ] || fail 'the package of the game is missing. Unpack its ZIP again to get the original'
  if [ -f "$res/app.asar" ]; then rm -f -- "$res/game.asar"; else mv -- "$res/game.asar" "$res/app.asar"; fi
  # only written when it is the same program; a newer one that was unpacked over it is left alone
  at=$(grep -aobF "$MARK" "$bin" | cut -d: -f1) || true
  if [[ $at =~ ^[0-9]+$ ]]; then
    at=$((at + 34))
    if [ "$({ head -c "$at" "$bin"; printf %s "$switches"; tail -c +$((at + ${#switches} + 1)) "$bin"; } | sha256sum | cut -d' ' -f1)" = "$(field program_sha256 "$pin")" ]; then
      printf %s "$switches" | dd of="$bin" bs=1 seek="$at" conv=notrunc status=none || fail 'nachtbahn-bin could not be changed back'
      [ "$(sha256sum < "$bin" | cut -d' ' -f1)" != "$(field program_sha256 "$pin")" ] || [ "$(sha256sum < "$res/app.asar" | cut -d' ' -f1)" != "$(field game_sha256 "$pin")" ] || same=yes
    fi
  fi
  rm -rf -- "${XDG_CONFIG_HOME:-$HOME/.config}/nachtbahn/Partitions/soundcloud" "${XDG_CONFIG_HOME:-$HOME/.config}/nachtbahn/Partitions/nb-beside"
  rm -f -- "${XDG_CONFIG_HOME:-$HOME/.config}/nachtbahn/nb-update.json"
  cd /
  rm -rf -- "$app" "$res/app.new"
  echo 'The mod is gone.'
  if [ $same = yes ]; then echo 'The game is the original again, byte for byte.'; else echo 'The game has changed since the installation, probably by a newer ZIP. Its own files were left as they are.'; fi
}
main "$@"
