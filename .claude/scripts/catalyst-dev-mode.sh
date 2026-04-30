#!/bin/bash
# Emite el modo de desarrollo activo (Framework o Solution) como additionalContext
# para el hook SessionStart, de modo que Claude aplique el mindset correcto.

MODE_FILE="${CLAUDE_PROJECT_DIR:-.}/.catalyst-dev-mode"
if [ -f "$MODE_FILE" ]; then
  MODE=$(tr -d '[:space:]' < "$MODE_FILE")
else
  MODE="Solution"
fi

MODE_LC=$(echo "$MODE" | tr '[:upper:]' '[:lower:]')

if [ "$MODE_LC" = "framework" ]; then
  read -r -d '' CONTEXT <<'EOF'
Current development mode: **Framework**

Mindset: "Who else might need this?" — generalize, extract, document.

Rules for this mode:
- Plan and prepare code for future uses even if not needed right now (unless cost is high).
- Extract composables, shared components, and utilities to @aurora/.
- Create and update skills to document patterns.
- Write code that is easy for AI to read, understand, and reuse.
- Prioritize clarity and reusability over speed.

Switch mode with `/catalyst-dev-mode solution` if the task is a concrete requirement to deliver fast.
EOF
else
  read -r -d '' CONTEXT <<'EOF'
Current development mode: **Solution**

Mindset: "What's the shortest path?" — consume, don't build.

Rules for this mode:
- Use existing tools, composables, and components from @aurora/.
- Use the Aurora CLI first (aurora load, aurora add, etc.). Code manually only as last resort.
- Stay within the established architecture. Only add new architecture if imperatively required.
- Optimize for delivering the requirement, not for future flexibility.
- Follow the patterns documented in skills — don't invent new ones.

Switch mode with `/catalyst-dev-mode framework` if the task requires building reusable abstractions.
EOF
fi

jq -nc --arg ctx "$CONTEXT" '{hookSpecificOutput: {hookEventName: "SessionStart", additionalContext: $ctx}}'
