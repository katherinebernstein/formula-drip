#!/bin/zsh -f
# Open the browser game in its own Chrome profile. The autoplay option
# applies to this Chrome process and never changes regular Chrome settings.
set -eu
here=${0:a:h}
game="$here/../tools/broadcast.html"
if [[ -f "$game" ]]; then
  game=${game:a}
else
  game="$here/Raindrop Racing.html"
fi
[[ -f "$game" ]] || { print -u2 'Keep this shortcut beside Raindrop Racing.html.'; exit 1; }

game=${game//\%/%25}
game=${game//\#/%23}
game=${game//\?/%3F}
game=${game// /%20}
chrome_args=(
  "--user-data-dir=$HOME/Library/Application Support/Raindrop Racing/Chrome"
  --no-first-run --no-default-browser-check
  --autoplay-policy=no-user-gesture-required
  "--app=file://$game"
)
if [[ ${1:-} == --print-args ]]; then
  print -rl -- "${chrome_args[@]}"
  exit 0
fi
exec /usr/bin/open -na 'Google Chrome' --args "${chrome_args[@]}"
