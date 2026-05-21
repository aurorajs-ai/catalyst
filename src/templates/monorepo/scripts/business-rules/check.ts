/**
 * Focused, fast validation. Four modes selected by argument shape:
 *
 *   pnpm br:check <bc>/<aggregate>     # rules touching this aggregate
 *   pnpm br:check BR-<BC>-<AGG>-<NNN>  # one specific rule
 *   pnpm br:check --branch <name>      # rules potentially impacted by branch diff
 *   pnpm br:check --pr <number>        # rules impacted by a GitHub PR (uses gh)
 *   pnpm br:check                       # rules touched by current working tree
 */
import { readFileSync, existsSync } from 'node:fs';
import { resolve } from 'node:path';
import { spawnSync } from 'node:child_process';
import { findRepoRoot } from './parse-catalog';
import type { CatalogIndex, IndexedRule } from './types';

interface Args {
  mode: 'aggregate' | 'rule' | 'branch' | 'pr' | 'working';
  aggregate?: string;
  ruleId?: string;
  branch?: string;
  prNumber?: string;
}

function parseArgs(): Args {
  const args = process.argv.slice(2);
  const branchIdx = args.indexOf('--branch');
  if (branchIdx >= 0) return { mode: 'branch', branch: args[branchIdx + 1] };
  const prIdx = args.indexOf('--pr');
  if (prIdx >= 0) return { mode: 'pr', prNumber: args[prIdx + 1] };
  const positional = args.find((a) => !a.startsWith('--'));
  if (!positional) return { mode: 'working' };
  if (/^BR-[A-Z0-9-]+$/.test(positional)) return { mode: 'rule', ruleId: positional };
  if (positional.includes('/')) return { mode: 'aggregate', aggregate: positional };
  console.error(`✗ Argumento no reconocido: ${positional}`);
  process.exit(1);
}

function loadIndex(repoRoot: string): CatalogIndex {
  const path = resolve(repoRoot, 'cliter/business-rules-index.json');
  if (!existsSync(path)) {
    console.error('✗ El índice no existe. Ejecuta `pnpm br:generate` primero.');
    process.exit(1);
  }
  return JSON.parse(readFileSync(path, 'utf-8')) as CatalogIndex;
}

function globToRegex(glob: string): RegExp {
  // Minimal glob → regex translation (** = any path segments, * = no separator).
  let re = '^';
  let i = 0;
  while (i < glob.length) {
    const c = glob[i];
    if (c === '*' && glob[i + 1] === '*') {
      re += '.*';
      i += 2;
      if (glob[i] === '/') i++;
    } else if (c === '*') {
      re += '[^/]*';
      i++;
    } else if (c === '?') {
      re += '[^/]';
      i++;
    } else if ('.+()[]{}|^$\\'.includes(c)) {
      re += '\\' + c;
      i++;
    } else {
      re += c;
      i++;
    }
  }
  re += '$';
  return new RegExp(re);
}

function rulesByPath(index: CatalogIndex, paths: string[]): IndexedRule[] {
  const out: Set<string> = new Set();
  for (const entry of index.byPath) {
    const re = globToRegex(entry.pattern);
    for (const p of paths) {
      if (re.test(p)) {
        for (const id of entry.ruleIds) out.add(id);
        break;
      }
    }
  }
  return Array.from(out)
    .map((id) => index.byId[id])
    .filter(Boolean);
}

function gitDiffFiles(args: { from?: string; to?: string }): string[] {
  const cmd = ['diff', '--name-only'];
  if (args.from && args.to) cmd.push(`${args.from}...${args.to}`);
  else if (args.from) cmd.push(args.from);
  const r = spawnSync('git', cmd, { encoding: 'utf-8' });
  if (r.status !== 0) {
    console.error('✗ git diff falló:', r.stderr);
    process.exit(1);
  }
  return (r.stdout ?? '')
    .split('\n')
    .map((s) => s.trim())
    .filter(Boolean);
}

function workingTreeFiles(): string[] {
  const r = spawnSync(
    'git',
    ['status', '--porcelain', '--untracked-files=normal'],
    { encoding: 'utf-8' },
  );
  if (r.status !== 0) {
    console.error('✗ git status falló:', r.stderr);
    process.exit(1);
  }
  return (r.stdout ?? '')
    .split('\n')
    .map((line) => line.slice(3).trim())
    .filter(Boolean);
}

function prFiles(prNumber: string): string[] {
  const r = spawnSync(
    'gh',
    ['pr', 'view', prNumber, '--json', 'files', '-q', '.files[].path'],
    { encoding: 'utf-8' },
  );
  if (r.status !== 0) {
    console.error('✗ gh pr view falló (¿gh autenticado?):', r.stderr);
    process.exit(1);
  }
  return (r.stdout ?? '')
    .split('\n')
    .map((s) => s.trim())
    .filter(Boolean);
}

function printRule(rule: IndexedRule): void {
  console.log(`  ${rule.id} — ${rule.title}`);
  console.log(`    state=${rule.state}  severity=${rule.severity}`);
  console.log(`    file: ${rule.filePath}`);
}

function checkAggregate(index: CatalogIndex, aggregate: string): void {
  const ids = index.byAggregate[aggregate] ?? [];
  if (ids.length === 0) {
    console.log(`Sin reglas para el agregado \`${aggregate}\`.`);
    return;
  }
  console.log(`Reglas para \`${aggregate}\`: ${ids.length}\n`);
  for (const id of ids) printRule(index.byId[id]);
}

function checkRule(index: CatalogIndex, ruleId: string): void {
  const rule = index.byId[ruleId];
  if (!rule) {
    console.error(`✗ Regla no encontrada: ${ruleId}`);
    process.exit(1);
  }
  console.log(`${rule.id} — ${rule.title}\n`);
  console.log(`  state:      ${rule.state}`);
  console.log(`  severity:   ${rule.severity}`);
  console.log(`  BCs:        ${rule.bounded_contexts.join(', ')}`);
  console.log(`  Aggregates: ${rule.aggregates.join(', ')}`);
  console.log(`  Paths:`);
  for (const p of rule.paths) console.log(`    - ${p}`);
  console.log(`  Last updated: ${rule.last_updated}`);
  console.log(`  File: ${rule.filePath}`);
}

function checkPaths(repoRoot: string, index: CatalogIndex, paths: string[]): void {
  if (paths.length === 0) {
    console.log('Sin archivos modificados.');
    return;
  }
  const rules = rulesByPath(index, paths);
  console.log(`Archivos modificados: ${paths.length}`);
  console.log(`Reglas potencialmente impactadas: ${rules.length}\n`);
  for (const r of rules) printRule(r);
  if (rules.length > 0) {
    console.log(
      '\n› Considera revisar estas reglas antes de mergear o documentar las nuevas/derogadas en el `proposal.md` del cambio (si pasaste por OpenSpec).',
    );
  }
  void repoRoot;
}

function main(): void {
  const args = parseArgs();
  const repoRoot = findRepoRoot();
  const index = loadIndex(repoRoot);

  switch (args.mode) {
    case 'aggregate':
      checkAggregate(index, args.aggregate!);
      break;
    case 'rule':
      checkRule(index, args.ruleId!);
      break;
    case 'branch': {
      const branch = args.branch ?? 'HEAD';
      const paths = gitDiffFiles({ from: 'main', to: branch });
      checkPaths(repoRoot, index, paths);
      break;
    }
    case 'pr': {
      const paths = prFiles(args.prNumber!);
      checkPaths(repoRoot, index, paths);
      break;
    }
    case 'working': {
      const paths = workingTreeFiles();
      checkPaths(repoRoot, index, paths);
      break;
    }
  }
}

main();
