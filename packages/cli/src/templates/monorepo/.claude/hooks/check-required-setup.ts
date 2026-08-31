#!/usr/bin/env tsx
/**
 * SessionStart hook — verify the project's REQUIRED harness setup: the plugins are
 * installed AND enabled, the required output style is active, and the `openspec`
 * CLI is on PATH.
 *
 * Skills/commands/agents/hooks travel with the repo in `.claude/`; PLUGINS do not —
 * they are external per-user installs. This hook is the recurring safety net that
 * complements the native onboarding (`extraKnownMarketplaces` + `enabledPlugins` in
 * `.claude/settings.json`, which prompts install on folder-trust). The native side
 * resolves first-run install; this hook catches "skipped the prompt" / "later
 * disabled it" on every fresh start.
 *
 * The OUTPUT STYLE has the same shape of defect. `.claude/settings.json` declares
 * the project default, but `/output-style` writes the pick to
 * `.claude/settings.local.json`, which is gitignored AND wins the merge. So a
 * developer who switches style once keeps that style forever, with no symptom. The
 * check reads the merge, not the tracked file, and reports the override.
 *
 * Required plugins (see also `.claude/settings.json` enabledPlugins):
 *   - engram@engram                       → persistent memory (custom marketplace)
 *   - superpowers@claude-plugins-official → base skills + TDD discipline
 *   - code-review@claude-plugins-official → Quality Gate verification (/code-review)
 *   - ste100@codely                       → the ASD-STE100 output style (custom marketplace)
 *
 * Required output style: `ste100:ASD-STE100` — the id is `<plugin name>:<style
 * name>`, where the style name is the `name:` frontmatter of
 * `output-styles/asd-ste100.md` inside the `ste100@codely` plugin. The two checks
 * are related but independent: the plugin only PROVIDES the style, it does not
 * activate it.
 *
 * Required CLI: `openspec` (`@fission-ai/openspec`, global install) — backs the
 * /opsx:* commands. Like the plugins, it is per-user and cannot travel with the
 * repo.
 *
 * NON-BLOCKING by design. It NEVER stops the session:
 *   - Acts only on `source == "startup"` (skips resume/clear/compact to avoid noise).
 *   - Reads MERGED runtime state via `claude plugins list --json` (a user-level
 *     `false` overrides a project-level `true`; raw settings files would miss that).
 *   - Resolves the output style from the settings files in precedence order, because
 *     `claude config get` needs API credit and fails on an exhausted account.
 *   - On any unmet requirement → emits `systemMessage` (human) + `additionalContext`
 *     (model) with the fix commands.
 *   - ANY failure (CLI absent, non-zero, unparseable, unexpected throw) → exit 0,
 *     silent. A broken check must never block startup.
 */
import { execFileSync } from 'node:child_process';
import { readFileSync, realpathSync } from 'node:fs';
import { homedir } from 'node:os';
import { join } from 'node:path';
import { fileURLToPath } from 'node:url';

export interface RequiredPlugin {
  id: string;
  why: string;
  /** `owner/repo` of the marketplace that serves it — omit for the official one. */
  marketplace?: string;
}

export const REQUIRED: RequiredPlugin[] = [
  { id: 'engram@engram', why: 'memoria persistente', marketplace: 'Gentleman-Programming/engram' },
  { id: 'superpowers@claude-plugins-official', why: 'skills base + TDD' },
  { id: 'code-review@claude-plugins-official', why: 'verificación Quality Gate' },
  {
    id: 'ste100@codely',
    why: 'output style ASD-STE100',
    marketplace: 'CodelyTV/agent-harness',
  },
];

export const REQUIRED_OUTPUT_STYLE = 'ste100:ASD-STE100';

/**
 * The `openspec` CLI backs the /opsx:* workflow. Same defect shape as the plugins:
 * it is a global per-user install, so the repo cannot carry it.
 */
export const REQUIRED_CLI = {
  command: 'openspec',
  why: 'workflow SDD (/opsx:*)',
  install: 'pnpm add -g @fission-ai/openspec',
} as const;

export interface PluginEntry {
  id?: string;
  enabled?: boolean;
}

export interface Report {
  systemMessage: string;
  additionalContext: string;
}

if (isInvokedDirectly()) main();

/** Required plugins that no scope reports as enabled. */
export function findMissingPlugins(
  plugins: PluginEntry[],
  required: RequiredPlugin[] = REQUIRED,
): RequiredPlugin[] {
  const enabledIds = new Set(
    plugins.filter((p) => p.enabled === true && typeof p.id === 'string').map((p) => p.id),
  );

  return required.filter((r) => !enabledIds.has(r.id));
}

/**
 * First `outputStyle` declared across `sources`, which arrive as raw JSON in
 * PRECEDENCE ORDER (highest first). A source that is absent, empty, unparseable or
 * silent on the key falls through — never throws.
 */
export function resolveOutputStyle(sources: string[]): string | null {
  for (const raw of sources) {
    let parsed: unknown;
    try {
      parsed = JSON.parse(raw);
    } catch {
      continue;
    }
    if (typeof parsed !== 'object' || parsed === null) continue;

    const value = (parsed as { outputStyle?: unknown }).outputStyle;
    if (typeof value === 'string' && value.length > 0) return value;
  }

  return null;
}

/** The two messages to emit, or `null` when every requirement is met. */
export function buildReport(
  missing: RequiredPlugin[],
  outputStyle: string | null,
  openspecInstalled: boolean,
): Report | null {
  const styleIsWrong = outputStyle !== REQUIRED_OUTPUT_STYLE;
  if (missing.length === 0 && !styleIsWrong && openspecInstalled) return null;

  const humanParts: string[] = [];
  const modelParts: string[] = [];

  if (missing.length > 0) {
    const human = missing.map((m) => `${m.id} (${m.why})`).join(', ');
    const installCmds = missing.map((m) => `claude plugin install ${m.id}`).join(' && ');
    const marketplaceNote = missing
      .filter((m) => m.marketplace !== undefined)
      .map(
        (m) =>
          ` ${m.id} vive en un marketplace custom — si el install falla, ejecuta primero \`claude plugins marketplace add ${m.marketplace}\`.`,
      )
      .join('');

    humanParts.push(
      `⚠ Plugins requeridos por el proyecto no activos: ${human}. Instala con: ${installCmds}.${marketplaceNote}`,
    );
    modelParts.push(
      `REQUIRED PROJECT PLUGINS MISSING OR DISABLED: ${human}. ` +
        `Tell the user (in their language) that these plugins are required for this project's workflow, ` +
        `and give the install commands: ${installCmds}.${marketplaceNote}`,
    );
  }

  if (styleIsWrong) {
    const active = outputStyle === null ? 'ninguno' : `"${outputStyle}"`;

    humanParts.push(
      `⚠ Output style requerido no activo: "${REQUIRED_OUTPUT_STYLE}" (activo: ${active}). ` +
        `Ejecuta \`/output-style\` y elige ASD-STE100.`,
    );
    modelParts.push(
      `REQUIRED OUTPUT STYLE NOT ACTIVE: this project requires "${REQUIRED_OUTPUT_STYLE}" ` +
        `but the active one is ${active}. Tell the user (in their language) to run ` +
        `\`/output-style\` and choose ASD-STE100.`,
    );
  }

  if (!openspecInstalled) {
    humanParts.push(
      `⚠ CLI requerido no instalado: \`${REQUIRED_CLI.command}\` (${REQUIRED_CLI.why}). ` +
        `Instala con: ${REQUIRED_CLI.install}.`,
    );
    modelParts.push(
      `REQUIRED CLI MISSING: the \`${REQUIRED_CLI.command}\` CLI (${REQUIRED_CLI.why}) is not on PATH. ` +
        `Tell the user (in their language) that this project's /opsx:* commands need it, ` +
        `and give the install command: ${REQUIRED_CLI.install}.`,
    );
  }

  return { systemMessage: humanParts.join(' '), additionalContext: modelParts.join(' ') };
}

function main(): void {
  try {
    run();
  } catch {
    // Never let a hook bug block startup.
    process.exit(0);
  }
}

function run(): void {
  // Only on fresh starts — not resume/clear/compact.
  let source = '';
  try {
    const raw = readFileSync(0, 'utf-8');
    if (raw.trim()) source = (JSON.parse(raw) as { source?: string }).source ?? '';
  } catch {
    process.exit(0);
  }
  if (source !== 'startup') process.exit(0);

  const report = buildReport(
    findMissingPlugins(readPlugins()),
    resolveOutputStyle(readSettings()),
    isOpenspecInstalled(),
  );
  if (report === null) process.exit(0);

  const payload = {
    continue: true,
    systemMessage: report.systemMessage,
    hookSpecificOutput: {
      hookEventName: 'SessionStart',
      additionalContext: report.additionalContext,
    },
  };
  process.stdout.write(JSON.stringify(payload));
  process.exit(0);
}

/**
 * Merged runtime state is the reliable source for plugins (the CLI reflects the
 * user<project<local merge; reading a single settings.json would not).
 */
function readPlugins(): PluginEntry[] {
  try {
    const out = execFileSync('claude', ['plugins', 'list', '--json'], {
      encoding: 'utf-8',
      stdio: ['ignore', 'pipe', 'ignore'],
      timeout: 10_000,
    });
    const parsed: unknown = JSON.parse(out);

    return Array.isArray(parsed) ? (parsed as PluginEntry[]) : [];
  } catch {
    // CLI not on PATH / non-zero / unparseable → degrade to silent (never block).
    process.exit(0);
  }
}

/**
 * Unlike `readPlugins`, a failure here is the FINDING, not a reason to go silent:
 * the `claude` CLI failing means the CHECK is broken; `openspec` failing means the
 * requirement is unmet.
 */
function isOpenspecInstalled(): boolean {
  try {
    execFileSync(REQUIRED_CLI.command, ['--version'], {
      stdio: ['ignore', 'ignore', 'ignore'],
      timeout: 10_000,
    });

    return true;
  } catch {
    return false;
  }
}

/**
 * Raw settings JSON in precedence order, highest first. There is no CLI equivalent
 * for this one: `claude config get` performs an authenticated call and dies on an
 * account with no credit, so the files are the only dependable read.
 */
function readSettings(): string[] {
  const projectDir = process.env.CLAUDE_PROJECT_DIR ?? process.cwd();

  return [
    '/Library/Application Support/ClaudeCode/managed-settings.json',
    join(projectDir, '.claude', 'settings.local.json'),
    join(projectDir, '.claude', 'settings.json'),
    join(homedir(), '.claude', 'settings.json'),
  ].map((path) => {
    try {
      return readFileSync(path, 'utf-8');
    } catch {
      return '';
    }
  });
}

/**
 * Guard so importing this file from a test does not execute the hook — `main()`
 * reads stdin, which BLOCKS a test process instead of failing it.
 *
 * realpathSync, not resolve: a symlinked checkout (or a symlinked entry path) makes
 * the two spellings differ, the guard returns false, and the hook goes silently
 * dark. Matches the sibling guard in `instructions-loaded-log.ts`.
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
