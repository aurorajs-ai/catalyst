#!/bin/bash
# Hook: SessionStart (startup)
# Shows a rotating tip once per workday to encourage good practices.
#
# Tips are loaded from daily-tips.txt (one tip per line).
# A tip is shown only on the first session start of each calendar day;
# subsequent sessions on the same day exit silently.

set -euo pipefail

SCRIPT_DIR="$(cd "$(dirname "$0")" && pwd)"
STATE_FILE="$SCRIPT_DIR/.last-tip-date"
TIPS_FILE="$SCRIPT_DIR/daily-tips.txt"

today=$(date +%Y-%m-%d)

# Bail out if a tip has already been shown today
if [ -f "$STATE_FILE" ] && [ "$(cat "$STATE_FILE")" = "$today" ]; then
  exit 0
fi

# Load tips
if [ ! -f "$TIPS_FILE" ]; then
  exit 0
fi

filtered=()
while IFS= read -r line || [ -n "$line" ]; do
  [ -n "$line" ] && filtered+=("$line")
done < "$TIPS_FILE"
total=${#filtered[@]}

if [ "$total" -eq 0 ]; then
  exit 0
fi

# Rotate tip by day of year for a stable daily rotation
day_of_year=$(date +%j)
# Strip leading zeros to avoid octal interpretation
day_of_year=$((10#$day_of_year))
tip_index=$(( (day_of_year - 1) % total ))
tip="${filtered[$tip_index]}"

# Persist today's date so we don't repeat on the same day
echo "$today" > "$STATE_FILE"

# Emit as systemMessage so Claude relays it to the user
printf '{"continue": true, "systemMessage": "💡 %s"}\n' "${tip//\"/\\\"}"
