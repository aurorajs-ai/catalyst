/**
 * rewrite.ts — codemod that gives every relative and path-aliased specifier under a target tree
 * its explicit ESM suffix: `.js` for a file target, `/index.js` for a directory carrying an
 * `index.ts`. One purpose, one script — see `README.md` for what it must never grow into.
 *
 * Inputs are two, and only two (design.md, "The codemod: inputs, idempotence, location, fate"):
 *   1. The `paths` map of the target tsconfig — turns an aliased specifier into a candidate path.
 *   2. The file system — decides whether that candidate is a file or a barrel directory.
 * Nothing here infers an author's intent; it re-spells a specifier the tree already resolves.
 *
 * Usage:
 *   pnpm esm:specifiers <tsconfig> <dir...> [--check]
 *   node --import tsx scripts/esm-specifiers/rewrite.ts backend/tsconfig.json backend/src backend/test
 *
 * `--check` reports what WOULD change (or what is unresolvable) without writing anything, and
 * exits non-zero if either list is non-empty. Without it, a clean plan (no unresolved specifiers)
 * is written to disk.
 *
 * An unresolvable specifier is never guessed at or skipped: `planRewrite` reports every one with
 * its file and line, and `main()` refuses to write anything while any remain — a partially
 * rewritten tree from a failed run is its own kind of silent failure.
 */
import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';

// ── Types ─────────────────────────────────────────────────────────────────────

/** `pattern → [absolute target, wildcard kept as literal '*']`, e.g. `'@app/*': ['/repo/backend/src/@app/*']`. */
export type TsconfigPaths = Record<string, string[]>;

export interface ExtractedSpecifier {
  specifier: string;
  line: number;
  /** Character offset of the specifier's first character (inside the quotes), for splicing. */
  start: number;
  end: number;
}

export type TargetClassification =
  | { kind: 'unchanged' }
  | { kind: 'file' }
  | { kind: 'directory-index' }
  | { kind: 'unresolvable' };

export interface RewriteResult {
  newSource: string;
  changed: boolean;
  unresolved: { specifier: string; line: number }[];
}

export interface RewritePlan {
  changedFiles: { path: string; newSource: string }[];
  unresolved: { file: string; specifier: string; line: number }[];
}

// ── loadTsconfigPaths ────────────────────────────────────────────────────────

/**
 * Reads `compilerOptions.paths` and resolves each target relative to the tsconfig's OWN
 * directory. The repo declares no `baseUrl` (design.md, "Rejected alternatives"), so this is the
 * only base TypeScript itself would use.
 */
export function loadTsconfigPaths(tsconfigPath: string): TsconfigPaths {
  const raw = fs.readFileSync(tsconfigPath, 'utf8');
  const parsed = JSON.parse(raw) as { compilerOptions?: { paths?: Record<string, string[]> } };
  const relativePaths = parsed.compilerOptions?.paths ?? {};
  const configDir = path.dirname(tsconfigPath);

  const result: TsconfigPaths = {};
  for (const [pattern, targets] of Object.entries(relativePaths)) {
    result[pattern] = targets.map((target) => path.join(configDir, target));
  }
  return result;
}

/**
 * Matches an aliased specifier against the wildcard (`<prefix>/*`) patterns of a tsconfig `paths`
 * map — the only shape `backend/tsconfig.json` and `packages/core-back/tsconfig.json` declare.
 * Returns the resolved absolute path with no extension, or undefined when nothing matches (a bare
 * package specifier).
 */
function resolveAlias(specifier: string, tsconfigPaths: TsconfigPaths): string | undefined {
  for (const [pattern, targets] of Object.entries(tsconfigPaths)) {
    if (!pattern.endsWith('/*')) continue;
    const prefix = pattern.slice(0, -2);
    if (!specifier.startsWith(`${prefix}/`)) continue;

    const target = targets[0];
    if (target === undefined || !target.endsWith('/*')) continue;

    const rest = specifier.slice(prefix.length + 1);
    return path.join(target.slice(0, -2), rest);
  }
  return undefined;
}

// ── classifySpecifier ─────────────────────────────────────────────────────────

/**
 * Decides what a specifier needs: nothing (bare package or already explicit), `.js` (file target)
 * or `/index.js` (directory target carrying `index.ts`) — or reports it unresolvable.
 */
export function classifySpecifier(
  specifier: string,
  importerAbsPath: string,
  tsconfigPaths: TsconfigPaths,
  exists: (absPath: string) => boolean,
): TargetClassification {
  if (specifier.endsWith('.js')) {
    return { kind: 'unchanged' };
  }

  const candidateBase = specifier.startsWith('.')
    ? path.resolve(path.dirname(importerAbsPath), specifier)
    : resolveAlias(specifier, tsconfigPaths);

  if (candidateBase === undefined) {
    return { kind: 'unchanged' };
  }

  if (exists(`${candidateBase}.ts`)) {
    return { kind: 'file' };
  }
  if (exists(path.join(candidateBase, 'index.ts'))) {
    return { kind: 'directory-index' };
  }
  return { kind: 'unresolvable' };
}

/** Appends the suffix a classification decided, to the ORIGINAL specifier text — never rebuilt. */
function suffixFor(classification: TargetClassification): string {
  if (classification.kind === 'file') return '.js';
  if (classification.kind === 'directory-index') return '/index.js';
  return '';
}

// ── extractSpecifiers ─────────────────────────────────────────────────────────

const REWRITABLE_SPECIFIER_PATTERNS: RegExp[] = [
  // import/export ... from '...' — covers `import type` too, both share the `from` clause.
  /\b(?:import|export)\b[\s\S]*?\bfrom\s+(['"])(.*?)\1/g,
  // Dynamic import('...') with a literal.
  /\bimport\(\s*(['"])(.*?)\1\s*\)/g,
  // jest.mock(...) / vi.mock(...)
  /\b(?:jest|vi)\.mock\(\s*(['"])(.*?)\1/g,
  // jest.requireActual(...) / vi.importActual(...)
  /\b(?:jest\.requireActual|vi\.importActual)\(\s*(['"])(.*?)\1/g,
  // jest.requireMock(...) / vi.importMock(...), tolerating a generic type argument
  // (`vi.importMock<typeof import('...')>(...)`), single- or multi-line, between the call
  // name and its opening parenthesis.
  /\b(?:jest\.requireMock|vi\.importMock)\s*(?:<[\s\S]*?>)?\(\s*(['"])(.*?)\1/g,
];

/** Extracts every rewritable specifier from source text, with the exact offsets of its text. */
export function extractSpecifiers(source: string): ExtractedSpecifier[] {
  const results: ExtractedSpecifier[] = [];

  for (const pattern of REWRITABLE_SPECIFIER_PATTERNS) {
    for (const match of source.matchAll(pattern)) {
      const quote = match[1];
      const specifier = match[2];
      if (quote === undefined || specifier === undefined || match.index === undefined) continue;

      const wrapped = `${quote}${specifier}${quote}`;
      const wrappedOffset = match[0].lastIndexOf(wrapped);
      const start = match.index + wrappedOffset + 1;
      const end = start + specifier.length;

      results.push({ specifier, start, end, line: lineNumberAt(source, start) });
    }
  }

  results.sort((a, b) => a.start - b.start);
  return results;
}

function lineNumberAt(source: string, offset: number): number {
  let line = 1;
  for (let i = 0; i < offset; i++) {
    if (source[i] === '\n') line++;
  }
  return line;
}

// ── rewriteSource ─────────────────────────────────────────────────────────────

/**
 * Rewrites every resolvable specifier in `source`, splicing offsets back-to-front so an earlier
 * edit never invalidates a later offset. Unresolvable specifiers are left byte-for-byte untouched
 * and reported — never guessed at.
 */
export function rewriteSource(
  source: string,
  importerAbsPath: string,
  tsconfigPaths: TsconfigPaths,
  exists: (absPath: string) => boolean,
): RewriteResult {
  const specifiers = extractSpecifiers(source);
  const unresolved: { specifier: string; line: number }[] = [];
  const edits: { start: number; end: number; suffix: string }[] = [];

  for (const found of specifiers) {
    const classification = classifySpecifier(found.specifier, importerAbsPath, tsconfigPaths, exists);

    if (classification.kind === 'unresolvable') {
      unresolved.push({ specifier: found.specifier, line: found.line });
      continue;
    }
    if (classification.kind === 'unchanged') {
      continue;
    }

    edits.push({ start: found.start, end: found.end, suffix: suffixFor(classification) });
  }

  // Unresolvable specifiers stop the file's rewrite: writing the resolvable half of a file that
  // also has a broken import would hide the failure behind a build that still looks mechanical.
  if (unresolved.length > 0) {
    return { newSource: source, changed: false, unresolved };
  }

  edits.sort((a, b) => b.start - a.start);
  let newSource = source;
  for (const edit of edits) {
    newSource = newSource.slice(0, edit.end) + edit.suffix + newSource.slice(edit.end);
  }

  return { newSource, changed: newSource !== source, unresolved: [] };
}

// ── planRewrite / applyRewrite — filesystem-backed orchestration ─────────────

function collectTsFiles(dir: string, accumulator: string[]): void {
  for (const entry of fs.readdirSync(dir, { withFileTypes: true })) {
    if (entry.name === 'node_modules' || entry.name === 'dist') continue;

    const absolutePath = path.join(dir, entry.name);
    if (entry.isDirectory()) {
      collectTsFiles(absolutePath, accumulator);
    } else if (entry.isFile() && entry.name.endsWith('.ts')) {
      accumulator.push(absolutePath);
    }
  }
}

/** Plans the rewrite over every `.ts` file under `targetDirs`, touching disk only to read. */
export function planRewrite(tsconfigPath: string, targetDirs: string[]): RewritePlan {
  const tsconfigPaths = loadTsconfigPaths(tsconfigPath);
  const exists = (absPath: string): boolean => fs.existsSync(absPath);

  const changedFiles: RewritePlan['changedFiles'] = [];
  const unresolved: RewritePlan['unresolved'] = [];

  const files: string[] = [];
  for (const dir of targetDirs) {
    collectTsFiles(dir, files);
  }

  for (const filePath of files) {
    const source = fs.readFileSync(filePath, 'utf8');
    const result = rewriteSource(source, filePath, tsconfigPaths, exists);

    for (const item of result.unresolved) {
      unresolved.push({ file: filePath, specifier: item.specifier, line: item.line });
    }
    if (result.changed) {
      changedFiles.push({ path: filePath, newSource: result.newSource });
    }
  }

  return { changedFiles, unresolved };
}

/** Writes only the files a plan marked as changed. Never called while `plan.unresolved` is non-empty. */
export function applyRewrite(plan: RewritePlan): void {
  for (const { path: filePath, newSource } of plan.changedFiles) {
    fs.writeFileSync(filePath, newSource);
  }
}

// ── Entry point ───────────────────────────────────────────────────────────────

function main(): void {
  const args = process.argv.slice(2);
  const check = args.includes('--check');
  const positional = args.filter((arg) => arg !== '--check');
  const [tsconfigPath, ...targetDirs] = positional;

  if (tsconfigPath === undefined || targetDirs.length === 0) {
    console.error('Usage: esm-specifiers <tsconfig> <dir...> [--check]');
    process.exit(1);
  }

  const plan = planRewrite(path.resolve(tsconfigPath), targetDirs.map((dir) => path.resolve(dir)));

  if (plan.unresolved.length > 0) {
    console.error(`${plan.unresolved.length} unresolvable specifier(s):`);
    for (const item of plan.unresolved) {
      console.error(`  ${item.file}:${item.line} — '${item.specifier}'`);
    }
    process.exit(1);
  }

  if (check) {
    if (plan.changedFiles.length > 0) {
      console.error(`${plan.changedFiles.length} file(s) still need rewriting:`);
      for (const file of plan.changedFiles) {
        console.error(`  ${file.path}`);
      }
      process.exit(1);
    }
    console.log('Nothing to rewrite — every specifier is already explicit.');
    return;
  }

  applyRewrite(plan);
  console.log(`Rewrote ${plan.changedFiles.length} file(s).`);
}

// Entry point guard: only run when invoked directly, not when imported by the test runner.
// Both sides go through realpath — Node resolves a symlinked project directory for the ESM
// entry module (`import.meta.url`) but leaves `process.argv[1]` as typed, so a plain compare
// silently misses on a symlinked path (e.g. macOS `/tmp` → `/private/tmp`).
const entryPath = process.argv[1];
if (entryPath !== undefined && fs.realpathSync(entryPath) === fs.realpathSync(fileURLToPath(import.meta.url))) {
  main();
}
