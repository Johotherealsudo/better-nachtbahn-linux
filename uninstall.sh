#!/usr/bin/env bash
# Removes NACHTBAHN and the mod from this PC. Scores and settings stay, the SoundCloud login goes.
set -euo pipefail
main() {
  local game root
  game=$(dirname "$(readlink -f "$0")") root=$(dirname "$(dirname "$(readlink -f "$0")")")
  [ -f "$game/electron.txt" ] && [ -f "$game/resources/app/linux.json" ] && [ "$(basename "$game")" = game ] || { echo 'Not removed: this is not an installed mod.' >&2; exit 1; }
  if pgrep -u "$(id -u)" -f "^$game/nachtbahn" >/dev/null 2>&1; then echo 'Not removed: NACHTBAHN is running. Close it and try again.' >&2; exit 1; fi
  cd "$HOME"
  rm -rf -- "$game" "${XDG_CONFIG_HOME:-$HOME/.config}/nachtbahn/Partitions/soundcloud"
  rm -f -- "${XDG_DATA_HOME:-$HOME/.local/share}/applications/better-nachtbahn.desktop"
  rmdir -- "$root" 2>/dev/null || true
  local allowed=/etc/apparmor.d/better-nachtbahn-$(id -u)
  if grep -qsF "\"$game/nachtbahn\"" "$allowed"; then
    echo "Your password is needed to remove the game's permission file: $allowed"
    { sudo apparmor_parser -R "$allowed" && sudo rm -f -- "$allowed"; } || echo 'The permission file is still there. It does no harm without the game.'
  fi
  echo 'NACHTBAHN and the mod are gone. Your scores are still in ~/.config/nachtbahn.'
}
main "$@"
