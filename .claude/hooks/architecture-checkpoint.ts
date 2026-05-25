#!/usr/bin/env tsx
/**
 * PreToolUse hook — interrupts creation of NEW architectural files in
 * backend/src/@(api|app|aurora|bridges)/... until the model has verified the
 * target location with the `catalyst-project-structure` skill.
 *
 * Hook contract:
 *   - Receives `{ tool_name, tool_input, ... }` via stdin (Claude Code).
 *   - Exit 0 → tool proceeds.
 *   - Exit 2 + stderr → tool blocked, message shown to the AI.
 *
 * Block-once-per-path-per-session semantics:
 *   - The first Write to a NEW architectural path is blocked with a message
 *     pointing the model to the catalyst-project-structure skill.
 *   - The path is appended to a per-project state file
 *     (`.claude/.cache/architecture-checkpoint.txt`). On retry to the same path,
 *     the hook allows the write (assumes the skill was consulted between attempts).
 *   - The state file is wiped on `SessionStart` (see `.claude/settings.json`),
 *     so each new session starts with a clean slate. This is essential: without
 *     the wipe, the hook would silently degrade over time as the cache accumulated
 *     every architectural path ever created in the project.
 *   - Edits to EXISTING files are never intercepted — `@aurora-catalyst-generated`
 *     header files are fully editable; Cliter's `.origin` reconciliation handles regen.
 *
 * Failsafe: any error in the hook itself exits 0 (never block on hook bugs).
 */
import { existsSync, mkdirSync, readFileSync, writeFileSync } from 'node:fs';
import { dirname, resolve } from 'node:path';

interface HookInput {
  tool_name?: string;
  tool_input?: {
    file_path?: string;
    content?: string;
  };
  cwd?: string;
}

const WATCHED_PATTERN = /backend\/src\/@(api|app|aurora|bridges)\//;

main();

function main(): void {
  let raw = '';
  try {
    raw = readFileSync(0, 'utf-8');
  } catch {
    process.exit(0);
  }

  let input: HookInput;
  try {
    input = JSON.parse(raw) as HookInput;
  } catch {
    process.exit(0);
  }

  if (input.tool_name !== 'Write') process.exit(0);
  const filePath = input.tool_input?.file_path;
  if (!filePath) process.exit(0);
  if (!WATCHED_PATTERN.test(filePath)) process.exit(0);

  // Editing an existing file is fine — the @aurora-catalyst-generated header
  // is editable; .origin reconciliation handles regen.
  if (existsSync(filePath)) process.exit(0);

  const projectDir =
    process.env.CLAUDE_PROJECT_DIR ?? input.cwd ?? process.cwd();
  const stateFile = resolve(projectDir, '.claude/.cache/architecture-checkpoint.txt');

  // Allow if this exact path was already surfaced by a previous hook trigger.
  // Assumption: between blocks, the model has consulted the skill.
  if (existsSync(stateFile)) {
    const verified = readFileSync(stateFile, 'utf-8').split('\n').filter(Boolean);
    if (verified.includes(filePath)) process.exit(0);
  }

  // Record this path so a retry will succeed.
  try {
    mkdirSync(dirname(stateFile), { recursive: true });
    const existing = existsSync(stateFile)
      ? readFileSync(stateFile, 'utf-8')
      : '';
    writeFileSync(stateFile, existing + filePath + '\n');
  } catch {
    // Non-fatal — proceed to block message anyway.
  }

  process.stderr.write(buildMessage(filePath));
  process.exit(2);
}

function buildMessage(filePath: string): string {
  return `
━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━
🏗  ARCHITECTURE CHECKPOINT — NEW FILE IN BACKEND SOURCE TREE

Target: ${filePath}

STOP. Before creating this file, you MUST do the following:

  1. Invoke Skill 'catalyst-project-structure' (lives in
     backend/.claude/skills/catalyst-project-structure/SKILL.md). It contains
     the canonical hierarchy + decision tree for "where does this code go".

  2. Verify against the skill:
     - Does the chosen folder match the layer's responsibility (@api / @app /
       @aurora / @bridges)?
     - Does the file name follow the project's naming convention?
     - Is there an EXISTING module/file with a similar purpose that you should
       extend instead of creating a parallel one?

  3. Check for the SHADOW MODULE antipattern:
     - Files with header '@aurora-catalyst-generated' ARE EDITABLE.
     - Cliter's '.origin' + content-hash system performs three-way merge on
       regen — your manual edits survive when the template doesn't conflict,
       and conflicts surface as '.origin' files for explicit reconciliation.
     - If you were about to create a parallel module to avoid touching a
       generated file: DON'T. Edit the generated file directly.

  4. If after verification you still need this exact file at this exact path,
     re-issue the Write. This hook will NOT block the same path twice in the
     same session.

━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━
`;
}
