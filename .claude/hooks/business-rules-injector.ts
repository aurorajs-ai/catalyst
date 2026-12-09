#!/usr/bin/env tsx
/**
 * PreToolUse hook (matcher `Write|Edit|MultiEdit`) — injects the business
 * rules that GOVERN the file about to be written, selected by PATH (the same
 * `paths` glob match every other catalog-driven hook uses), NEVER by prompt
 * text. This complements `inject-prompt-context.ts`'s UserPromptSubmit block
 * (which surfaces rules relevant to what the user ASKED for): this hook
 * surfaces rules relevant to what is actually about to be WRITTEN, even when
 * the prompt never mentioned them.
 *
 * Selection, in order:
 *   1. Load `blueprint/business-rules-index.json` (fail-open: absent/corrupt →
 *      nothing to inject).
 *   2. `rulesByPath` (shared catalog runtime) — the rules whose `paths` globs
 *      match the edited file, same matcher `architecture-checkpoint.ts` and
 *      `harness-rules-content-guard.ts` use for Harness Rules.
 *   3. Exclude `derogated` rules and rules already injected THIS SESSION
 *      (`.claude/.cache/br-injected.json` — a running set of rule IDs, wiped
 *      on SessionStart alongside the other `.claude/.cache/` state).
 *   4. Cap at the 3 most relevant: `blocking` severity first, then rule id for
 *      a deterministic tie-break.
 *
 * Output is COMPACT on purpose (rule ID, title, one-paragraph `### Enunciado`
 * statement, severity) — this fires on EVERY Write/Edit/MultiEdit, so the
 * failure mode to guard against is flooding context, not under-informing.
 *
 * Emit channel (doc-verified — see the brief this hook was built from):
 * `additionalContext` for a PreToolUse hook requires the JSON
 * `hookSpecificOutput` envelope on stdout with exit 0 — plain stdout text is
 * NOT added to context for this hook event. The envelope must be sent
 * WITHOUT `permissionDecision`: setting it to `"allow"` would skip the
 * permission prompt entirely (permission escalation), whereas
 * `additionalContext` works fine without it — leaving the normal permission
 * flow untouched.
 *
 *   {"hookSpecificOutput":{"hookEventName":"PreToolUse","additionalContext":"..."}}
 *
 * Failsafe: this hook NEVER blocks. No matching rules, a missing/corrupt
 * index, or any internal error all degrade to a silent exit 0 with no output.
 * The entire body runs inside a try/catch whose handler is `process.exit(0)`.
 */
import { existsSync, mkdirSync, readFileSync, realpathSync, writeFileSync } from 'node:fs';
import { dirname, resolve } from 'node:path';
import { fileURLToPath } from 'node:url';
import { loadCatalogIndex, rulesByPath, toRepoRelative } from '../../scripts/_catalog-runtime/index.ts';
import { findRepoRoot } from '../../scripts/_catalog-runtime/repo-root.ts';
import type { IndexedRule } from '../../scripts/_catalog-runtime/types.ts';
import { loadRuleBody } from './inject-prompt-context.ts';

const BR_INDEX_FILE = 'blueprint/business-rules-index.json';
const BR_INJECTED_FILE = '.claude/.cache/br-injected.json';
const MAX_RULES_PER_EDIT = 3;
const MAX_STATEMENT_CHARS = 500;
const CONTENT_TOOLS = new Set(['Write', 'Edit', 'MultiEdit']);

interface HookInput {
  tool_name?: string;
  tool_input?: {
    file_path?: string;
  };
  cwd?: string;
}

interface InjectedIdsState {
  injectedIds: string[];
}

if (isInvokedDirectly()) main();

/**
 * Run main() ONLY when this file is the process entrypoint (the real hook
 * invocation), NOT when it is imported by the unit test — same guard shape as
 * every other hook in this directory.
 */
function isInvokedDirectly(): boolean {
  const entry = process.argv[1];
  if (!entry) return false;
  try {
    return realpathSync(entry) === realpathSync(fileURLToPath(import.meta.url));
  } catch {
    return false;
  }
}

function main(): void {
  try {
    run();
  } catch {
    // NEVER block on a hook bug. Degrade to "inject nothing" silently.
  }
  process.exit(0);
}

function run(): void {
  const input = readInput();
  if (input === null) return;

  if (typeof input.tool_name !== 'string' || !CONTENT_TOOLS.has(input.tool_name)) return;
  const filePath = input.tool_input?.file_path;
  if (typeof filePath !== 'string' || filePath.length === 0) return;

  const repoRoot = findRepoRoot(input.cwd ?? process.cwd());
  const index = loadCatalogIndex(repoRoot, BR_INDEX_FILE);
  if (index === null) return;

  const relativePath = toRepoRelative(repoRoot, filePath);
  const governing = rulesByPath(index, [relativePath]);
  if (governing.length === 0) return;

  const injectedIdsPath = resolve(repoRoot, BR_INJECTED_FILE);
  const alreadyInjected = readInjectedIds(injectedIdsPath);

  const selected = selectRulesToInject(governing, alreadyInjected);
  if (selected.length === 0) return;

  const additionalContext = buildAdditionalContext(repoRoot, selected);
  if (additionalContext.length === 0) return;

  // KNOWN LIMITATION (accepted for v1): recorded as injected here, BEFORE the
  // tool call's outcome is known — PreToolUse cannot observe whether this
  // edit is later denied by another hook. If it is, these rule IDs stay
  // suppressed as "already injected" for the rest of the session even though
  // the edit they governed never actually happened.
  const updated = new Set(alreadyInjected);
  for (const rule of selected) updated.add(rule.id);
  writeInjectedIds(injectedIdsPath, updated);

  const payload = {
    hookSpecificOutput: {
      hookEventName: 'PreToolUse',
      additionalContext,
    },
  };
  process.stdout.write(JSON.stringify(payload));
}

function readInput(): HookInput | null {
  let raw = '';
  try {
    raw = readFileSync(0, 'utf-8');
  } catch {
    return null;
  }
  if (!raw.trim()) return null;
  try {
    return JSON.parse(raw) as HookInput;
  } catch {
    return null;
  }
}

function readInjectedIds(path: string): Set<string> {
  try {
    if (!existsSync(path)) return new Set();
    const parsed: unknown = JSON.parse(readFileSync(path, 'utf-8'));
    if (typeof parsed !== 'object' || parsed === null) return new Set();
    const ids = (parsed as Partial<InjectedIdsState>).injectedIds;
    if (!Array.isArray(ids)) return new Set();
    return new Set(ids.filter((id): id is string => typeof id === 'string'));
  } catch {
    return new Set();
  }
}

function writeInjectedIds(path: string, ids: ReadonlySet<string>): void {
  mkdirSync(dirname(path), { recursive: true });
  const state: InjectedIdsState = { injectedIds: [...ids].sort() };
  writeFileSync(path, JSON.stringify(state));
}

/**
 * Filters `governingRules` down to what a single edit should surface:
 * dropping `derogated` rules and anything already injected this session, then
 * sorting `blocking` severity first (rule id as the deterministic tie-break)
 * and capping at `MAX_RULES_PER_EDIT`. Exported as a pure function for unit
 * testing — no filesystem, no session state.
 */
export function selectRulesToInject(
  governingRules: readonly IndexedRule[],
  alreadyInjected: ReadonlySet<string>,
): IndexedRule[] {
  const candidates = governingRules.filter(
    (rule) => rule.state !== 'derogated' && !alreadyInjected.has(rule.id),
  );
  const severityRank = (rule: IndexedRule): number => (rule.severity === 'blocking' ? 0 : 1);
  const sorted = [...candidates].sort((a, b) => {
    const rankDiff = severityRank(a) - severityRank(b);
    if (rankDiff !== 0) return rankDiff;
    return a.id.localeCompare(b.id);
  });
  return sorted.slice(0, MAX_RULES_PER_EDIT);
}

/**
 * Extracts the `### Enunciado` paragraph from a rule's markdown SECTION (the
 * text returned by `loadRuleBody` — heading through the next `## ` heading or
 * EOF). Returns `''` when the section has no `### Enunciado` heading.
 * Exported as a pure function for unit testing.
 */
export function extractEnunciado(section: string): string {
  const headingMatch = section.match(/^###\s+Enunciado\s*$/m);
  if (!headingMatch || headingMatch.index === undefined) return '';
  const start = headingMatch.index + headingMatch[0].length;
  const rest = section.slice(start);
  const nextHeadingIdx = rest.search(/^###\s/m);
  const statement = nextHeadingIdx === -1 ? rest : rest.slice(0, nextHeadingIdx);
  return statement.trim();
}

function truncate(text: string, maxChars: number): string {
  if (text.length <= maxChars) return text;
  return text.slice(0, maxChars) + '… (truncated)';
}

/**
 * Builds the COMPACT `additionalContext` string: one block per selected rule
 * (id, title, severity, one-paragraph statement). A rule whose body cannot be
 * located (moved file, parse mismatch) falls back to a bare id/title/severity
 * line rather than being dropped — the PATH match already confirmed relevance.
 */
function buildAdditionalContext(repoRoot: string, rules: readonly IndexedRule[]): string {
  const blocks = rules.map((rule) => {
    const body = loadRuleBody(repoRoot, rule.filePath, rule.id);
    const statement = body ? extractEnunciado(body) : '';
    const statementLine = statement.length > 0 ? truncate(statement, MAX_STATEMENT_CHARS) : '(sin Enunciado disponible)';
    return `${rule.id} — ${rule.title} [${rule.severity}]\n${statementLine}`;
  });

  const header = `Business rules que gobiernan este fichero (${BR_INDEX_FILE}):`;
  return [header, ...blocks].join('\n\n');
}
