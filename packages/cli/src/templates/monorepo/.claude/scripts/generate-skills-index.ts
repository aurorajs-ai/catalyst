import * as fs from 'node:fs';
import * as path from 'node:path';
import { fileURLToPath } from 'node:url';
import matter from 'gray-matter';
import type { SkillTrigger, SkillTriggerIndex } from '../../scripts/_catalog-runtime/types.ts';

const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);

// ─── Interfaces ───────────────────────────────────────────────
interface SkillGroup {
  /** Relative path from .claude/ (e.g. "skills/aurora-cqrs") */
  relativePath: string;
  /** .md files found in this group */
  files: string[];
}

interface IndexResult {
  groups: SkillGroup[];
  totalSkills: number;
  totalCommands: number;
  totalAgents: number;
  totalFiles: number;
}

interface ProjectResult {
  /** Project directory name (e.g. "backend", "frontend", or "root") */
  name: string;
  /** Absolute path to the project directory */
  projectDir: string;
  /** Index generation result */
  stats: IndexResult;
}

interface ValidationWarning {
  path: string;
  message: string;
}

// ─── Constants ────────────────────────────────────────────────
// Script lives in .claude/scripts/, so __dirname/../.. = monorepo root
const MONOREPO_ROOT = path.resolve(__dirname, '..', '..');
const MARKER_START = '<!-- catalyst-ai:skills-index -->';
const MARKER_END = '<!-- /catalyst-ai:skills-index -->';
const DEBOUNCE_MS = 500;

// Directories never worth walking: dependency trees and build outputs. A stale
// `dist/` copy of a scope would otherwise be discovered and get an index
// injected into a file nobody reads. Dot-directories are skipped separately
// (that also keeps the walk out of `.claude/` itself, which is inspected via
// existsSync, never traversed).
const PRUNED_DIRS = new Set(['node_modules', 'dist', 'coverage', 'build', 'out', 'tmp']);

// Root-relative prefixes pruned regardless of depth. The CLI's codegen scaffolds
// carry a MIRROR of the real `.claude/` + `CLAUDE.md`, copied verbatim by
// `scripts/packager/monorepo.mjs` — they are packager-owned codegen INPUT, not
// scopes. Injecting an index there would hand the same bytes two owners and
// produce a spurious scaffold diff on every SessionStart. Scoped to
// `src/templates` on purpose: `packages/cli` itself IS a legitimate scope the
// moment it grows its own `.claude/skills/`.
const PRUNED_PATH_PREFIXES = ['packages/cli/src/templates'];

// ─── Project discovery ───────────────────────────────────────

/** A scope is a directory carrying BOTH markers: `.claude/` and `CLAUDE.md`. */
function isScope(dir: string): boolean {
  return (
    fs.existsSync(path.join(dir, '.claude')) && fs.existsSync(path.join(dir, 'CLAUDE.md'))
  );
}

/**
 * Discover every scope in the monorepo — at ANY depth — that carries both
 * `.claude/` and `CLAUDE.md`.
 *
 * Requiring BOTH markers is what makes an unbounded walk safe: a lone
 * `CLAUDE.md` deep in source is not a scope, and there is nowhere to inject an
 * index without one. A discovered scope is NOT pruned, because the monorepo root
 * is itself a scope and every other one lives below it.
 *
 * Exported (and taking an explicit `root`) so the contract is unit-testable
 * against a fixture tree — see `generate-skills-index.test.ts`.
 */
export function discoverProjects(
  root: string = MONOREPO_ROOT,
): { name: string; projectDir: string }[] {
  const projects: { name: string; projectDir: string }[] = [];

  if (isScope(root)) projects.push({ name: 'root', projectDir: root });

  const walk = (dir: string): void => {
    let entries: fs.Dirent[];
    try {
      entries = fs.readdirSync(dir, { withFileTypes: true });
    } catch {
      // Unreadable directory (permissions, or a race with a concurrent delete).
      // Skip it — this runs on SessionStart and must never crash the session.
      return;
    }

    // Sorted so the discovery order — and therefore the log output — is stable.
    for (const entry of entries.sort((a, b) => a.name.localeCompare(b.name))) {
      if (!entry.isDirectory()) continue;
      if (entry.name.startsWith('.') || PRUNED_DIRS.has(entry.name)) continue;

      const projectDir = path.join(dir, entry.name);
      const relative = path.relative(root, projectDir).split(path.sep).join('/');
      if (PRUNED_PATH_PREFIXES.some((prefix) => relative === prefix || relative.startsWith(`${prefix}/`))) {
        continue;
      }

      if (isScope(projectDir)) {
        // POSIX separators regardless of platform: the name is a display label
        // and ends up in the generated index, which must not vary by OS.
        projects.push({
          name: path.relative(root, projectDir).split(path.sep).join('/'),
          projectDir,
        });
      }
      walk(projectDir);
    }
  };
  walk(root);

  return projects;
}

// ─── Scanning functions ───────────────────────────────────────

/** Recursively find .md files, ignoring logs/, scripts/, worktrees/, and node_modules/ */
function scanMdFiles(dir: string, baseDir: string): string[] {
  const results: string[] = [];
  if (!fs.existsSync(dir)) return results;

  const entries = fs.readdirSync(dir, { withFileTypes: true });
  for (const entry of entries) {
    const fullPath = path.join(dir, entry.name);
    const rel = path.relative(baseDir, fullPath);

    // Skip logs, scripts, worktrees, and node_modules directories. Without
    // pruning `worktrees`, this recurses into .claude/worktrees/<branch>/node_modules
    // whenever a worktree exists, repolluting the generated
    // skills-triggers-index.json and CLAUDE.md footer on every SessionStart.
    if (
      rel.startsWith('logs') ||
      rel.startsWith('scripts') ||
      rel.startsWith('worktrees') ||
      rel.startsWith('node_modules')
    ) {
      continue;
    }

    // OpenSpec 2.0 installs its skills as directory symlinks into `.agents/skills/`,
    // and `Dirent.isDirectory()` is false for a symlink: stat the target instead.
    const isDir = entry.isSymbolicLink()
      ? fs.statSync(fullPath, { throwIfNoEntry: false })?.isDirectory() === true
      : entry.isDirectory();

    if (isDir) {
      results.push(...scanMdFiles(fullPath, baseDir));
    } else if (entry.isFile() && entry.name.endsWith('.md')) {
      results.push(rel);
    }
  }
  return results;
}

// ─── Skill trigger index ──────────────────────────────────────
// Second output of this generator (D2 of `inject-skill-triggers-on-prompt`):
// `.claude/skills-triggers-index.json`, read by the `UserPromptSubmit` hook.
// Data-driven (D2) — indexes ANY `SKILL.md`, in ANY discovered scope, that
// declares `metadata.triggers`; no allowlist of names or scopes. Deterministic
// (D3) — a pure function of the `SKILL.md` files on disk, no timestamp.

const SKILL_TRIGGER_INDEX_FILE = 'skills-triggers-index.json';

/**
 * Reads `name` + `metadata.triggers` from a SKILL.md's YAML frontmatter.
 * Returns `null` for anything that disqualifies the file from the index:
 * unreadable, unparseable frontmatter (a handful of real SKILL.md carry an
 * unquoted colon in `description` that breaks YAML — this generator must
 * degrade that ONE file, not crash the whole SessionStart run), no `name`,
 * no `metadata.triggers`, an empty array, or a non-string entry.
 */
function readSkillFrontmatter(skillMdPath: string): { name: string; triggers: string[] } | null {
  let parsed: matter.GrayMatterFile<string>;
  try {
    const raw = fs.readFileSync(skillMdPath, 'utf-8');
    parsed = matter(raw);
  } catch {
    return null;
  }
  const name = parsed.data?.name;
  if (typeof name !== 'string') return null;
  const metadata = parsed.data?.metadata as Record<string, unknown> | undefined;
  const triggers = metadata?.triggers;
  if (!Array.isArray(triggers) || triggers.length === 0) return null;
  if (!triggers.every((t) => typeof t === 'string')) return null;
  return { name, triggers: triggers as string[] };
}

/**
 * Scans every discovered scope for `SKILL.md` files declaring
 * `metadata.triggers`, and returns one `SkillTrigger` entry per match — repo-
 * relative `path`, forward-slashed regardless of platform (mirrors the CLI
 * scaffold, which must not vary by OS).
 *
 * Exported (explicit `root`) so it is unit-testable against a fixture tree —
 * see `generate-skills-index.test.ts`.
 */
export function collectSkillTriggerEntries(root: string = MONOREPO_ROOT): SkillTrigger[] {
  const entries: SkillTrigger[] = [];
  const projects = discoverProjects(root);

  for (const project of projects) {
    const claudeDir = path.join(project.projectDir, '.claude');
    const mdFiles = scanMdFiles(claudeDir, claudeDir).filter((f) => f.endsWith('SKILL.md'));

    for (const relToClaudeDir of mdFiles) {
      const abs = path.join(claudeDir, relToClaudeDir);
      const frontmatter = readSkillFrontmatter(abs);
      if (frontmatter === null) continue;

      const repoRelativePath = path.relative(root, abs).split(path.sep).join('/');
      entries.push({ name: frontmatter.name, path: repoRelativePath, triggers: frontmatter.triggers });
    }
  }

  // Stable order regardless of scope-discovery order or filesystem readdir
  // order — required for D3 (byte-identical across runs).
  entries.sort((a, b) => a.path.localeCompare(b.path));
  return entries;
}

/** Serializes the index deterministically: sorted entries, no timestamp, trailing newline. */
function serializeSkillTriggerIndex(entries: SkillTrigger[]): string {
  const index: SkillTriggerIndex = { skills: entries };
  return JSON.stringify(index, null, 2) + '\n';
}

/**
 * Writes `.claude/skills-triggers-index.json` at the repo root — sibling of
 * `skills/`, `hooks/`, `scripts/` (D3), never inside `skills/` itself (that
 * directory is what Claude Code scans looking for skills).
 */
export function writeSkillTriggerIndex(root: string = MONOREPO_ROOT): SkillTriggerIndex {
  const entries = collectSkillTriggerEntries(root);
  const outPath = path.join(root, '.claude', SKILL_TRIGGER_INDEX_FILE);
  fs.writeFileSync(outPath, serializeSkillTriggerIndex(entries), 'utf-8');
  return { skills: entries };
}

/** Group files by category and subfolder */
function groupFiles(files: string[]): SkillGroup[] {
  const groupMap = new Map<string, string[]>();

  for (const file of files) {
    const parts = file.split(path.sep);

    let groupKey: string;
    if (parts[0] === 'skills' && parts.length > 2) {
      // skills/aurora-cqrs/SKILL.md → "skills/aurora-cqrs"
      groupKey = `${parts[0]}/${parts[1]}`;
    } else if (
      parts[0] === 'agents' &&
      parts.length > 2 &&
      parts[1] === 'assets'
    ) {
      // agents/assets/phone-patterns.md → "agents/assets"
      groupKey = 'agents/assets';
    } else {
      // commands/create-skill.md → "commands"
      // agents/catalyst-schema-manager.md → "agents"
      groupKey = parts[0];
    }

    if (!groupMap.has(groupKey)) groupMap.set(groupKey, []);
    groupMap.get(groupKey)!.push(parts[parts.length - 1]);
  }

  // Sort groups: skills/* first, then the rest
  const sortedKeys = [...groupMap.keys()].sort((a, b) => {
    const catOrder = (k: string) => {
      if (k.startsWith('skills/')) return 0;
      if (k === 'commands') return 1;
      if (k.startsWith('agents')) return 2;
      return 3;
    };
    const diff = catOrder(a) - catOrder(b);
    return diff !== 0 ? diff : a.localeCompare(b);
  });

  return sortedKeys.map((key) => {
    const rawFiles = groupMap.get(key)!;
    // SKILL.md first, then alphabetical
    const sorted = rawFiles.sort((a, b) => {
      if (a === 'SKILL.md') return -1;
      if (b === 'SKILL.md') return 1;
      return a.localeCompare(b);
    });
    // Remove duplicates
    const unique = [...new Set(sorted)];
    return { relativePath: key, files: unique };
  });
}

/** Generate the full compressed index */
function generateIndex(groups: SkillGroup[]): string {
  const header =
    '[Project Skills Index]|root:.claude|IMPORTANT:Prefer retrieval-led reasoning over pre-training.Read SKILL.md first,then related files.';
  const lines = groups.map((g) => `|${g.relativePath}:{${g.files.join(',')}}`);
  return MARKER_START + '\n' + header + lines.join('') + '\n' + MARKER_END;
}

/** Compute statistics from grouped results */
function computeStats(groups: SkillGroup[]): IndexResult {
  let totalSkills = 0;
  let totalCommands = 0;
  let totalAgents = 0;
  let totalFiles = 0;

  for (const g of groups) {
    totalFiles += g.files.length;
    if (g.relativePath.startsWith('skills/')) totalSkills++;
    else if (g.relativePath === 'commands') totalCommands = g.files.length;
    else if (g.relativePath.startsWith('agents')) totalAgents++;
  }

  return { groups, totalSkills, totalCommands, totalAgents, totalFiles };
}

// ─── CLAUDE.md injection ──────────────────────────────────────

function injectIndex(claudeMdPath: string, index: string): void {
  let content: string;

  if (fs.existsSync(claudeMdPath)) {
    content = fs.readFileSync(claudeMdPath, 'utf-8');
  } else {
    content = '';
  }

  const startIdx = content.indexOf(MARKER_START);
  const endIdx = content.indexOf(MARKER_END);

  if (startIdx !== -1 && endIdx !== -1) {
    // Replace between markers
    content =
      content.substring(0, startIdx) +
      index +
      content.substring(endIdx + MARKER_END.length);
  } else {
    // Append at end
    content = content.trimEnd() + '\n\n' + index + '\n';
  }

  fs.writeFileSync(claudeMdPath, content, 'utf-8');
}

// ─── Validation ───────────────────────────────────────────────

function validate(groups: SkillGroup[]): ValidationWarning[] {
  const warnings: ValidationWarning[] = [];

  for (const g of groups) {
    if (!g.relativePath.startsWith('skills/')) continue;

    if (!g.files.includes('SKILL.md')) {
      warnings.push({
        path: g.relativePath,
        message: 'SKILL.md not found',
      });
    } else if (g.files.length === 1) {
      warnings.push({
        path: g.relativePath,
        message: 'only contains SKILL.md (consider adding more docs)',
      });
    }
  }

  return warnings;
}

// ─── Watch mode ───────────────────────────────────────────────

function watchMode(verbose: boolean): void {
  console.log('👀 Watching for changes in all .claude/ directories...');

  let timeout: NodeJS.Timeout | null = null;

  const regenerate = (event?: string, filename?: string) => {
    if (timeout) clearTimeout(timeout);
    timeout = setTimeout(() => {
      const timestamp = new Date().toLocaleTimeString('en-US', {
        hour12: false,
      });
      if (filename) {
        console.log(`[${timestamp}] Change detected: ${filename}`);
      }
      const results = runAll(false, false, verbose);
      for (const r of results) {
        console.log(
          `[${timestamp}] ✓ ${r.name}: ${r.stats.totalSkills} skills, ${r.stats.totalCommands} commands, ${r.stats.totalAgents} agents`,
        );
      }
    }, DEBOUNCE_MS);
  };

  // Watch all .claude directories
  const projects = discoverProjects();
  for (const project of projects) {
    const claudeDir = path.join(project.projectDir, '.claude');
    try {
      fs.watch(claudeDir, { recursive: true }, (event, filename) => {
        if (filename?.endsWith('.md')) {
          regenerate(event, `${project.name}/${filename}`);
        }
      });
    } catch {
      // Directory might not support recursive watch
    }
  }

  if (verbose) {
    console.log(
      `  Watching ${projects.length} project(s): ${projects.map((p) => p.name).join(', ')}`,
    );
  }

  // Clean Ctrl+C exit
  process.on('SIGINT', () => {
    console.log('\n✓ Watch stopped');
    process.exit(0);
  });
}

// ─── Single project run ──────────────────────────────────────

function runProject(
  project: { name: string; projectDir: string },
  dryRun: boolean,
  validateFlag: boolean,
  verbose: boolean,
): ProjectResult {
  const claudeDir = path.join(project.projectDir, '.claude');
  const claudeMd = path.join(project.projectDir, 'CLAUDE.md');

  const files = scanMdFiles(claudeDir, claudeDir);
  const groups = groupFiles(files);
  const stats = computeStats(groups);
  const index = generateIndex(groups);

  if (verbose) {
    console.log(`\n  [${project.name}]`);
    console.log(`    .claude dir: ${claudeDir}`);
    console.log(`    .md files found: ${files.length}`);
    console.log(`    Groups generated: ${groups.length}`);
    for (const g of groups) {
      console.log(`      ${g.relativePath}: ${g.files.join(', ')}`);
    }
  }

  if (validateFlag) {
    const warnings = validate(groups);
    for (const g of groups) {
      if (g.relativePath.startsWith('skills/')) {
        const w = warnings.find((w) => w.path === g.relativePath);
        if (w) {
          console.log(`  ⚠ [${project.name}] ${g.relativePath}: ${w.message}`);
        } else {
          console.log(
            `  ✓ [${project.name}] ${g.relativePath}: SKILL.md found (${g.files.length} files)`,
          );
        }
      }
    }
  }

  if (dryRun) {
    console.log(`[dry-run] [${project.name}] Index generated (not written):`);
    console.log(index);
  } else {
    injectIndex(claudeMd, index);
  }

  return { name: project.name, projectDir: project.projectDir, stats };
}

// ─── Main execution ───────────────────────────────────────────

function runAll(
  dryRun: boolean,
  validateFlag: boolean,
  verbose: boolean,
): ProjectResult[] {
  const projects = discoverProjects();
  const results: ProjectResult[] = [];

  for (const project of projects) {
    results.push(runProject(project, dryRun, validateFlag, verbose));
  }

  // Single repo-wide index (D2/D3), NOT per-project — the hook reads one file.
  if (!dryRun) {
    const skillTriggerIndex = writeSkillTriggerIndex();
    if (verbose || !validateFlag) {
      console.log(`✓ skills-triggers-index.json: ${skillTriggerIndex.skills.length} skill(s) indexed`);
    }
  }

  if (!dryRun && !validateFlag) {
    for (const r of results) {
      console.log(
        `✓ ${r.name}: ${r.stats.totalSkills} skills, ${r.stats.totalCommands} commands, ${r.stats.totalAgents} agents`,
      );
    }
    console.log(`✓ ${results.length} CLAUDE.md files updated`);
  }

  return results;
}

// ─── CLI ──────────────────────────────────────────────────────

function main(): void {
  const args = process.argv.slice(2);

  if (args.includes('--help')) {
    console.log(`
Usage: npx tsx .claude/scripts/generate-skills-index.ts [options]

Scans all project directories in the monorepo that have a .claude/ directory
and a CLAUDE.md file. For each one, generates a skills index from its .claude/
contents and injects it into its CLAUDE.md between the marker comments.

Flags:
  --dry-run     Show index in console without writing to CLAUDE.md
  --watch       Watch all .claude/ dirs for changes and regenerate automatically
  --validate    Verify each skill has SKILL.md, report warnings
  --verbose     Show detailed process information
  --help        Show help

Examples:
  npx tsx .claude/scripts/generate-skills-index.ts --dry-run --validate
  npx tsx .claude/scripts/generate-skills-index.ts --watch --verbose
`);
    return;
  }

  const dryRun = args.includes('--dry-run');
  const validateFlag = args.includes('--validate');
  const verbose = args.includes('--verbose');
  const watch = args.includes('--watch');

  // Initial run
  runAll(dryRun, validateFlag, verbose);

  // Watch mode
  if (watch) {
    watchMode(verbose);
  }
}

/**
 * Run main() ONLY when this file is the process entrypoint (the real SessionStart
 * invocation via `npx tsx generate-skills-index.ts`), NOT when it is imported by
 * the unit test. Without this guard, importing the module to test
 * `discoverProjects` would execute main() and rewrite every CLAUDE.md on disk.
 */
function isInvokedDirectly(): boolean {
  const entry = process.argv[1];
  if (!entry) return false;
  try {
    return fs.realpathSync(entry) === fs.realpathSync(fileURLToPath(import.meta.url));
  } catch {
    // Resolution failure → do NOT run main(). A missed index regeneration is a
    // recoverable degradation; an unintended rewrite of every CLAUDE.md is not.
    return false;
  }
}

if (isInvokedDirectly()) main();
