#!/bin/bash
# Hook: PostToolUse (Bash)
# Shows a rotating tip every N commits to encourage good practices.
#
# Receives JSON input from Claude Code with tool_input containing the command.
# Only triggers on successful "git commit" commands.

set -euo pipefail

input=$(cat)
tool_input=$(echo "$input" | jq -r '.tool_input.command // ""')

# Only act on git commit commands
if ! echo "$tool_input" | grep -q "git commit"; then
  exit 0
fi

# Counter file
COUNTER_FILE="$CLAUDE_PROJECT_DIR/.claude/hooks/.commit-count"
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

# Rotating tips
tips=(
  "Has completado $count commits en esta sesión. ¿Has usado /review-module recientemente? Te ayuda a asegurar que tu código mantiene coherencia con el resto de la aplicación."
  "Llevas $count commits. Recuerda: /review-module analiza naming, estructura y patrones de un módulo completo. Ideal antes de dar por cerrado un módulo."
  "¡$count commits! Buen ritmo. Tip: ejecuta /review-module <modulo> para una auditoría de coherencia antes de pasar al siguiente módulo."
  "Checkpoint: $count commits. ¿El módulo en el que trabajas sigue alineado con los patrones del proyecto? /review-module te da una respuesta objetiva."
  "Has acumulado $count commits. Un buen momento para ejecutar /review-module y verificar que todas las piezas encajan entre sí."
)

# Pick tip based on counter (rotate through array)
tip_index=$(( (count / TIPS_INTERVAL - 1) % ${#tips[@]} ))
tip="${tips[$tip_index]}"

# Output as JSON systemMessage so Claude shows it to the user
echo "{\"continue\": true, \"systemMessage\": \"💡 $tip\"}"
