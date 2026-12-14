/**
 * Shared check engine. The duplicated git plumbing, arg parsing, index loading
 * and mode dispatch from both `check.ts` files collapse here (fix #15).
 *
 * Fixes landed here:
 *  - #5: `workingTreeFiles` uses `git status --porcelain -z` and parses the
 *    NUL-delimited form, taking the NEW path on renames/copies (the post-NUL
 *    token is the OLD path → skip it). `-z` disables quoting, so no brittle
 *    `slice(3)` + quote-stripping.
 *  - #6: `--branch` is genuinely optional; when omitted it defaults to the
 *    current branch. The base is `defaultBaseBranch()` (origin/HEAD → origin/main
 *    → merge-base), NOT a literal `main`. The diff uses `<base>...<branch>`
 *    triple-dot (merge-base semantics).
 *  - #13: `loadIndex` wraps `JSON.parse` in try/catch with a friendly
 *    "ejecuta pnpm <generateCmd>" message.
 */
import { readFileSync, existsSync } from 'node:fs';
import { resolve } from 'node:path';
import { spawnSync } from 'node:child_process';
import { rulesByPath } from './glob';
import { findRepoRoot } from './repo-root';
import type { CatalogIndex, IndexedRule } from './types';

const CHECK_MODE = {
  AGGREGATE: 'aggregate',
  RULE: 'rule',
  BRANCH: 'branch',
  PR: 'pr',
  WORKING: 'working',
} as const;

export type CheckMode = (typeof CHECK_MODE)[keyof typeof CHECK_MODE];

export { CHECK_MODE };

export interface Args {
  mode: CheckMode;
  aggregate?: string;
  ruleId?: string;
  branch?: string;
  prNumber?: string;
}

export interface ParseArgsOptions {
  /** Regex a positional argument must match to be treated as a rule id (e.g. `^BR-[A-Z0-9-]+$`). */
  ruleIdRegex: RegExp;
}

export interface CheckMessages {
  /** Hint printed under impacted rules (catalog-specific wording). */
  mergeHint: string;
  /** Message printed when an aggregate has no indexed rules (catalog-specific). */
  aggregateEmpty?: string;
}

export interface CheckOptions {
  /** Index JSON path relative to repo root. */
  indexPath: string;
  /** Generate command name used in error hints (e.g. `br:generate`). */
  generateCmd: string;
  /** Regex a positional must match to be treated as a rule id. */
  ruleIdRegex: RegExp;
  messages: CheckMessages;
}

function runGit(args: string[], failureMessage: string): string {
  const result = spawnSync('git', args, { encoding: 'utf-8' });
  if (result.status !== 0) {
    console.error(`✗ ${failureMessage}:`, result.stderr);
    process.exit(1);
  }
  return result.stdout ?? '';
}

/**
 * Resolves the repository's default base branch: prefers the symbolic ref of
 * `origin/HEAD`, then `origin/main` when it exists, then falls back to the
 * literal `origin/main` ref name. Never crashes in checkouts without
 * `origin/HEAD`.
 */
export function defaultBaseBranch(): string {
  const originHead = spawnSync(
    'git',
    ['symbolic-ref', '--short', 'refs/remotes/origin/HEAD'],
    { encoding: 'utf-8' },
  );
  if (originHead.status === 0) {
    const ref = (originHead.stdout ?? '').trim();
    if (ref) return ref;
  }
  const originMain = spawnSync('git', ['rev-parse', '--verify', '--quiet', 'origin/main'], {
    encoding: 'utf-8',
  });
  if (originMain.status === 0) return 'origin/main';
  return 'origin/main';
}

/** Returns the current branch name (`git symbolic-ref --short HEAD`). */
export function currentBranch(): string {
  return runGit(['symbolic-ref', '--short', 'HEAD'], 'git symbolic-ref falló').trim();
}

export function parseCheckArgs(opts: ParseArgsOptions): Args {
  const argv = process.argv.slice(2);
  const branchIndex = argv.indexOf('--branch');
  if (branchIndex >= 0) {
    // --branch is genuinely optional in value: omitting it means "current branch".
    const value = argv[branchIndex + 1];
    const branch = value && !value.startsWith('--') ? value : undefined;
    return { mode: CHECK_MODE.BRANCH, branch };
  }
  const prIndex = argv.indexOf('--pr');
  if (prIndex >= 0) return { mode: CHECK_MODE.PR, prNumber: argv[prIndex + 1] };
  const positional = argv.find((arg) => !arg.startsWith('--'));
  if (!positional) return { mode: CHECK_MODE.WORKING };
  if (opts.ruleIdRegex.test(positional)) return { mode: CHECK_MODE.RULE, ruleId: positional };
  if (positional.includes('/')) return { mode: CHECK_MODE.AGGREGATE, aggregate: positional };
  console.error(`✗ Argumento no reconocido: ${positional}`);
  process.exit(1);
}

export function gitDiffFiles(args: { from?: string; to?: string }): string[] {
  const cmd = ['diff', '--name-only'];
  if (args.from && args.to) cmd.push(`${args.from}...${args.to}`);
  else if (args.from) cmd.push(args.from);
  const stdout = runGit(cmd, 'git diff falló');
  return stdout
    .split('\n')
    .map((line) => line.trim())
    .filter(Boolean);
}

/**
 * Changed files in the working tree, parsed from `git status --porcelain -z`.
 * Entries are NUL-delimited; each entry is `XY <path>` at fixed offset 3. For a
 * rename/copy (`R`/`C` in either status column), the FOLLOWING NUL field is the
 * OLD path and is discarded — we keep the NEW path only. `-z` disables quoting.
 */
export function workingTreeFiles(): string[] {
  const stdout = runGit(
    ['status', '--porcelain', '-z', '--untracked-files=normal'],
    'git status falló',
  );
  const entries = stdout.split('\0');
  const out: string[] = [];
  for (let index = 0; index < entries.length; index++) {
    const entry = entries[index];
    if (!entry) continue;
    const status = entry.slice(0, 2);
    const path = entry.slice(3);
    if (!path) continue;
    out.push(path);
    // Rename/copy: the next NUL field is the OLD path — consume and discard it.
    if (status[0] === 'R' || status[0] === 'C' || status[1] === 'R' || status[1] === 'C') {
      index++;
    }
  }
  return out;
}

export function prFiles(prNumber: string): string[] {
  const result = spawnSync(
    'gh',
    ['pr', 'view', prNumber, '--json', 'files', '-q', '.files[].path'],
    { encoding: 'utf-8' },
  );
  if (result.status !== 0) {
    console.error('✗ gh pr view falló (¿gh autenticado?):', result.stderr);
    process.exit(1);
  }
  return (result.stdout ?? '')
    .split('\n')
    .map((line) => line.trim())
    .filter(Boolean);
}

export function loadIndex(
  repoRoot: string,
  indexPath: string,
  generateCmd: string,
): CatalogIndex {
  const path = resolve(repoRoot, indexPath);
  if (!existsSync(path)) {
    console.error(`✗ El índice no existe. Ejecuta \`pnpm ${generateCmd}\` primero.`);
    process.exit(1);
  }
  let raw: string;
  try {
    raw = readFileSync(path, 'utf-8');
  } catch (err) {
    console.error(`✗ No se pudo leer el índice: ${err instanceof Error ? err.message : err}`);
    process.exit(1);
  }
  try {
    return JSON.parse(raw) as CatalogIndex;
  } catch {
    console.error(`✗ El índice está corrupto. Ejecuta \`pnpm ${generateCmd}\`.`);
    process.exit(1);
  }
}

function printRule(rule: IndexedRule): void {
  console.log(`  ${rule.id} — ${rule.title}`);
  console.log(`    state=${rule.state}  severity=${rule.severity}`);
  console.log(`    file: ${rule.filePath}`);
}

function checkAggregate(index: CatalogIndex, aggregate: string, messages: CheckMessages): void {
  const ids = index.byAggregate[aggregate] ?? [];
  if (ids.length === 0) {
    const detail = messages.aggregateEmpty ? ` (${messages.aggregateEmpty})` : '';
    console.log(`Sin reglas para el agregado \`${aggregate}\`.${detail}`);
    return;
  }
  console.log(`Reglas para \`${aggregate}\`: ${ids.length}\n`);
  for (const id of ids) printRule(index.byId[id]);
}

/**
 * The lines `br:check <id>` / `hr:check <id>` print for one rule. A tombstone
 * has no aggregates, paths or severity, so it prints where its history lives.
 */
export function ruleViewLines(rule: IndexedRule): string[] {
  const head = [`${rule.id} — ${rule.title}\n`, `  state:      ${rule.state}`];
  if (rule.tombstone) {
    const { derogatedOn, change, successors } = rule.tombstone;
    return [
      ...head,
      `  Derogada:   ${derogatedOn}`,
      `  Cambio:     ${change}`,
      `  Sucesoras:  ${successors.join(', ') || '—'}`,
      `  File: ${rule.filePath}`,
    ];
  }
  return [
    ...head,
    `  severity:   ${rule.severity}`,
    `  BCs:        ${rule.bounded_contexts.join(', ')}`,
    `  Aggregates: ${rule.aggregates.join(', ')}`,
    `  Paths:`,
    ...rule.paths.map((path) => `    - ${path}`),
    `  Last updated: ${rule.last_updated}`,
    `  File: ${rule.filePath}`,
  ];
}

function checkRule(index: CatalogIndex, ruleId: string): void {
  const rule = index.byId[ruleId];
  if (!rule) {
    console.error(`✗ Regla no encontrada: ${ruleId}`);
    process.exit(1);
  }
  for (const line of ruleViewLines(rule)) console.log(line);
}

function checkPaths(index: CatalogIndex, paths: string[], messages: CheckMessages): void {
  if (paths.length === 0) {
    console.log('Sin archivos modificados.');
    return;
  }
  const rules = rulesByPath(index, paths);
  console.log(`Archivos modificados: ${paths.length}`);
  console.log(`Reglas potencialmente impactadas: ${rules.length}\n`);
  for (const rule of rules) printRule(rule);
  if (rules.length > 0) {
    console.log(`\n${messages.mergeHint}`);
  }
}

export function runCheck(opts: CheckOptions): void {
  const args = parseCheckArgs({ ruleIdRegex: opts.ruleIdRegex });
  const repoRoot = findRepoRoot();
  const index = loadIndex(repoRoot, opts.indexPath, opts.generateCmd);

  switch (args.mode) {
    case CHECK_MODE.AGGREGATE:
      checkAggregate(index, args.aggregate ?? '', opts.messages);
      break;
    case CHECK_MODE.RULE:
      checkRule(index, args.ruleId ?? '');
      break;
    case CHECK_MODE.BRANCH: {
      const branch = args.branch ?? currentBranch();
      const base = defaultBaseBranch();
      const paths = gitDiffFiles({ from: base, to: branch });
      checkPaths(index, paths, opts.messages);
      break;
    }
    case CHECK_MODE.PR: {
      const paths = prFiles(args.prNumber ?? '');
      checkPaths(index, paths, opts.messages);
      break;
    }
    case CHECK_MODE.WORKING: {
      const paths = workingTreeFiles();
      checkPaths(index, paths, opts.messages);
      break;
    }
  }
}
