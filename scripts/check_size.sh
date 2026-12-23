#!/usr/bin/env bash
# Quality gate: blocks megafiles. Fails if any source file exceeds MAX_FILE_LINES lines.
set -euo pipefail

MAX_FILE_LINES=1000

violations=0
while IFS= read -r file; do
  lines=$(wc -l < "$file")
  if [ "$lines" -gt "$MAX_FILE_LINES" ]; then
    echo "QUALITY GATE: $file: $lines lines (max $MAX_FILE_LINES)"
    violations=1
  fi
done < <(find src \( -name '*.ts' -o -name '*.js' -o -name '*.svelte' \) -type f)

if [ "$violations" -ne 0 ]; then
  exit 1
fi
echo "File size gate OK (max $MAX_FILE_LINES lines)"
