#!/usr/bin/env bash
# tools/codex-lint.sh
#
# Cheap static guard that fails the build when the brand phrase is
# used in the wrong order. Reads the user's exact rule:
#   - "Tech Alien" is the allowed phrase on the LIVE site
#   - "Alien Tech" must not appear in any user-facing source file
#
# Run after every commit that touches *.html, *.svg, *.js, *.css, *.md,
# *.json. Exits non-zero on violation so the Pages build (when wired
# in via deploy.yml) blocks a regression before it goes live.
#
# Idempotent. safe to run locally.

set -euo pipefail

# Resolve the repo root regardless of where the script is invoked.
ROOT="$(git rev-parse --show-toplevel 2>/dev/null || echo ".")"
cd "$ROOT"

# Single Flutter-style brand phrase (case-insensitive); Tech Alien
# is the only allowed phrasing. ALIEN TECH and Alien Tech are
# rejected everywhere we ship text.
WANT_RE='\bTech Alien\b'
BANNED_RE='\bAlien Tech\b'
BANNED_UPPER_RE='\bALIEN TECH\b'

SKIP_DIRS='(/node_modules/|/\.git/|/\.venv/|/_site/|/dist/|/\.next/)'

scan() {
  # Filter to source files only. -E so we don't need to escape |.
  # -I = skip binary, -r = recursive.
  grep -rIEnH "$1" . 2>/dev/null \
    | awk -F: '
        $1 ~ /'"$SKIP_DIRS"'/ { next }
        { print $0 }
      ' \
    | head -200
}

bad_lower=$(scan "$BANNED_RE"    | wc -l)
bad_upper=$(scan "$BANNED_UPPER_RE" | wc -l)
ok_cnt=$(scan "$WANT_RE" | wc -l)

echo "Tech Alien (correct)     : $ok_cnt location(s)"
echo "Alien Tech (forbidden)  : $bad_lower location(s)"
echo "ALIEN TECH (forbidden)  : $bad_upper location(s)"

if [ "$bad_lower" -gt 0 ] || [ "$bad_upper" -gt 0 ]; then
  echo
  echo "BRAND DRIFT — fixing required." >&2
  echo "Replace any 'Alien Tech' / 'ALIEN TECH' with 'Tech Alien'." >&2
  scan "$BANNED_RE"    | sed -E 's/^(.*):[0-9]+:.*$/\1/' | sort -u
  scan "$BANNED_UPPER_RE" | sed -E 's/^(.*):[0-9]+:.*$/\1/' | sort -u
  exit 1
fi
exit 0
