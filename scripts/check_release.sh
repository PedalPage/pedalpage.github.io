#!/usr/bin/env bash
# Every push to main goes live: fails unless the version is higher than in the base commit
# and has its entry in CHANGELOG.md. Usage: check_release.sh [base], default origin/main.
set -euo pipefail

base=${1:-origin/main}
version_of() { node -p 'JSON.parse(require("fs").readFileSync(0, "utf8")).version'; }

old=$(git show "$base:package.json" | version_of)
new=$(version_of < package.json)

fail() {
  echo "RELEASE CHECK: $1"
  exit 1
}

highest=$(printf '%s\n' "$old" "$new" | sort -V | tail -n 1)
if [ "$new" = "$old" ] || [ "$highest" != "$new" ]; then
  fail "raise the version in package.json: it is $new, the base has $old"
fi
if grep -qi '^## Unreleased' CHANGELOG.md; then
  fail "rename the Unreleased section of CHANGELOG.md to $new"
fi
# At least one list item between the heading of this version and the next one.
if ! awk -v heading="## $new" '
  { sub(/\r$/, "") }
  /^## / { inside = ($0 == heading) }
  inside && /^- / { found = 1 }
  END { exit !found }' CHANGELOG.md; then
  fail "CHANGELOG.md has no entry for $new"
fi
echo "Release check OK ($old -> $new)"
