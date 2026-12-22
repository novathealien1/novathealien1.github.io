#!/usr/bin/env bash
# tools/codex-lint.sh
#
# Cheap static guard that fails the build when the brand phrase is
# used in the wrong order. Reads the user's exact rule:
#   - "Tech Alien" is the allowed phrase on the LIVE site
#   - "Alien Tech" must not appear in any user-facing source file
#
# Run after any commit that touches *.html, *.svg, *.js, *.css, *.md,
# *.json. Exits non-zero on violation so you can wire it into a CI
# step, an editor save hook, or a Make target.
#
# Idempotent. safe to run locally without network access.

set -euo pipefail

newline=$'\n'
ok_list=""
bad_list=""
bad_upper=""

# Resolve the repo root regardless of where the script is invoked.
ROOT="$(git rev-parse --show-toplevel 2>/dev/null || pwd)"
cd "$ROOT"

# Single Flutter-style brand phrase (case-insensitive); Tech Alien
# is the only allowed phrasing. ALIEN TECH and Alien Tech are
# rejected everywhere we ship text.
WANT_TOKEN="Tech Alien"
BANNED_LOW="alien tech"
BANNED_UPPER="ALIEN TECH"

should_skip() {
  # pure bash case test against the relative file path
  case "$1" in
    */node_modules/*|*/.git/*|*/.venv/*|*/_site/*|*/dist/*|*/.next/*) return 0 ;;
    *) return 1 ;;
  esac
}

ok_list=""
bad_lower=""
bad_upper=""

# Iterate over the source files we ship. Filters down before invoking
# grep so we don't pay the regex cost for every binary under .git.
while IFS= read -r -d '' f; do
  should_skip "$f" && continue
  # grep -F for fixed-string speed; -ci case-insensitive; -H print name
  lower_hit=$(grep -Fci -- "$BANNED_LOW"  "$f" || true)
  if [ "$lower_hit" -gt 0 ]; then
    bad_lower+="$f (${lower_hit})$newline"
  fi
  upper_hit=$(grep -Fci -- "$BANNED_UPPER" "$f" || true)
  if [ "$upper_hit" -gt 0 ]; then
    bad_upper+="$f (${upper_hit})$newline"
  fi
  ok_hit=$(grep -Fci -- "$WANT_TOKEN" "$f" || true)
  if [ "$ok_hit" -gt 0 ]; then
    ok_list+="$f (${ok_hit})$newline"
  fi
done < <(find . -type f \
          \( -name '*.html' -o -name '*.svg' -o -name '*.js' -o \
             -name '*.css' -o -name '*.md'  -o -name '*.json' \) \
          -not -path './node_modules/*' \
          -not -path './.git/*' \
          -not -path './_site/*' \
          -not -path './dist/*' \
          -not -path './.next/*' \
          -print0)

newline=$'\n'
ok_cnt=$(echo -n "$ok_list" | grep -c . || true)
bad_lower_cnt=$(echo -n "$bad_list" | grep -c . || true)
bad_upper_cnt=$(echo -n "$bad_upper" | grep -c . || true)

echo "Tech Alien (correct)    : $ok_cnt location(s)"
echo "Alien Tech (forbidden) : $bad_lower_cnt location(s)"
if [ "$bad_lower_cnt" -gt 0 ]; then
  echo "$bad_list" 1>&2
  echo "------" 1>&2
fi
echo "ALIEN TECH (forbidden) : $bad_upper_cnt location(s)"

if [ "$bad_lower_cnt" -gt 0 ] || [ "$bad_upper_cnt" -gt 0 ]; then
  echo 1>&2
  echo "BRAND DRIFT — replace 'Alien Tech' / 'ALIEN TECH' with 'Tech Alien'." 1>&2
  echo "Files:" 1>&2
  [ "$bad_lower_cnt" -gt 0 ] && echo "$bad_list" 1>&2
  [ "$bad_upper_cnt" -gt 0 ] && echo "$bad_upper" 1>&2
  exit 1
fi
exit 0
