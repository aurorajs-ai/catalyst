#!/bin/bash
# Hook: PostToolUse (Bash)
# Shows a rotating tip every N commits to encourage good practices.
#
# Receives JSON input from Claude Code with tool_input containing the command.
# Only triggers on successful "git commit" commands.
#
# Tips are loaded from commit-tips.txt (one tip per line).
# Use {count} as placeholder for the current commit count.

set -euo pipefail

input=$(cat)
tool_input=$(echo "$input" | jq -r '.tool_input.command // ""')

# Only act on git commit commands
if ! echo "$tool_input" | grep -q "git commit"; then
  exit 0
fi

SCRIPT_DIR="$(cd "$(dirname "$0")" && pwd)"
COUNTER_FILE="$SCRIPT_DIR/.commit-count"
TIPS_FILE="$SCRIPT_DIR/commit-tips.txt"
TIPS_INTERVAL=5

# Read or initialize counter
if [ -f "$COUNTER_FILE" ]; then
  count=$(cat "$COUNTER_FILE")
else
  count=0
fi

# Increment
count=$((count + 1))
echo "$count" > "$COUNTER_FILE"

# Only show tip every N commits
if [ $((count % TIPS_INTERVAL)) -ne 0 ]; then
  exit 0
fi

# Load tips from file
if [ ! -f "$TIPS_FILE" ]; then
  exit 0
fi

mapfile -t tips < "$TIPS_FILE"
total=${#tips[@]}

if [ "$total" -eq 0 ]; then
  exit 0
fi

# Pick tip based on counter (rotate through array)
tip_index=$(( (count / TIPS_INTERVAL - 1) % total ))
tip="${tips[$tip_index]}"

# Replace {count} placeholder
tip="${tip//\{count\}/$count}"

# Output as JSON systemMessage so Claude shows it to the user
echo "{\"continue\": true, \"systemMessage\": \"💡 $tip\"}"
