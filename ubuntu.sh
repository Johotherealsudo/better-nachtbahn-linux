#!/usr/bin/env bash
# Only for Ubuntu 24.04 and newer, and only when NACHTBAHN does not start there, with or without the mod.
#   bash ubuntu.sh /path/to/the/game     gives the game the permission to build its sandbox
#   bash ubuntu.sh remove                takes it away again
# Ubuntu forbids programs in the home folder the locked room (sandbox) in which Electron opens pages, and the game does not start without one.
# Starting it with --no-sandbox would open the lock. This gives the permission to this one program instead, with one small file in /etc/apparmor.d.
# That needs your password; the installer of the mod never does.
set -euo pipefail
FILE=/etc/apparmor.d/better-nachtbahn-plus-$(id -u)
fail() { printf 'Not done: %s\n' "$*" >&2; exit 1; }

main() {
  [ "$(id -u)" != 0 ] || fail 'run this as your normal user, it asks for your password itself'
  if [ "${1:-}" = remove ]; then
    [ -e "$FILE" ] || fail 'there is no such permission'
    sudo apparmor_parser -R "$FILE" || echo 'It was not active.'
    sudo rm -f -- "$FILE"
    echo 'The permission is gone.'
    return
  fi
  [ -f "${1:-}/nachtbahn-bin" ] || fail 'name the folder of the game: bash ubuntu.sh /path/to/the/game'
  [ "$(cat /proc/sys/kernel/apparmor_restrict_unprivileged_userns 2>/dev/null || echo 0)" = 1 ] || fail 'this system does not have that rule, so the cause is another one'
  local bin text
  bin=$(readlink -f -- "$1/nachtbahn-bin")
  # these signs mean something in such a file
  case $bin in *[\"\\*?{}\^@,]* | *[][]* | *$'\n'*) fail "the folder has a sign in its name that the file cannot hold: $bin" ;; esac
  text=$(printf 'abi <abi/4.0>,\ninclude <tunables/global>\nprofile better-nachtbahn-plus-%s "%s" flags=(unconfined) {\n  userns,\n}' "$(id -u)" "$bin")
  printf 'This goes into %s:\n\n%s\n\n' "$FILE" "$text"
  printf '%s\n' "$text" | sudo tee "$FILE" >/dev/null || fail 'the file could not be written'
  sudo apparmor_parser -r "$FILE" || { sudo rm -f -- "$FILE"; fail 'Ubuntu did not accept the file, it was removed again'; }
  echo 'Done. Start NACHTBAHN as always. If you move the game to another folder, run this again.'
}
main "$@"
