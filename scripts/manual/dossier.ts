/**
 * Builds the evidence dossier of one bounded context, grouped by module, as JSON.
 *
 * Without a range it lists the sources of the first release; with `vA..vB` it lists only what
 * changed between the two tags. Same repository state and arguments, same bytes.
 *
 * Run: pnpm manual:dossier <bc> [<vA>..<vB>]
 */
import { execFileSync } from 'node:child_process';
import { existsSync, readdirSync, readFileSync } from 'node:fs';
import { join, resolve } from 'node:path';
import { fileURLToPath } from 'node:url';
import matter from 'gray-matter';
import { parseProcesses, type CatalogProcess } from '../processes/catalog';

/** Pseudo-module for files and tasks that belong to the bounded context but to no module. */
const BC_MODULE = '_bc';

export type FileStatus = 'A' | 'M' | 'D';
export type RuleChange = 'added' | 'changed' | 'derogated';
export type ProcessChange = 'added' | 'changed' | 'retired';

export interface DossierFile {
  path: string;
  status?: FileStatus;
}

export interface DossierTask {
  id: string;
  title: string;
  status: string;
  file: string;
}

export interface DossierPrd {
  path: string;
  tasks: string[];
}

export interface DossierRule {
  id: string;
  title: string;
  change?: RuleChange;
}

export interface DossierProcess extends CatalogProcess {
  change?: ProcessChange;
}

export interface DossierRange {
  from: string;
  to: string;
  fromDate: string;
  toDate: string;
}

export interface Dossier {
  bc: string;
  range: DossierRange | null;
  files: Record<string, DossierFile[]>;
  tasks: Record<string, DossierTask[]>;
  prds: DossierPrd[];
  rules: Record<string, DossierRule[]>;
  processes: DossierProcess[];
}

export interface BuildDossierOptions {
  repoRoot: string;
  bc: string;
  range?: { from: string; to: string };
}

interface TaskRecord extends DossierTask {
  modules: string[];
  documentation: string[];
}

interface ParsedRule {
  id: string;
  title: string;
  state: string;
  module: string;
  section: string;
}

const TASK_DIRECTORIES = ['.backlog/tasks', '.backlog/archive/tasks', '.backlog/completed'];

const git = (repoRoot: string, args: string[]): string =>
  execFileSync('git', args, { cwd: repoRoot, encoding: 'utf8', maxBuffer: 256 * 1024 * 1024 });

const compare = (a: string, b: string): number => (a < b ? -1 : a > b ? 1 : 0);

const taskNumber = (id: string): number => Number(id.replace(/\D/g, ''));

const compareTaskIds = (a: string, b: string): number => taskNumber(a) - taskNumber(b) || compare(a, b);

const boundedContextRoots = (bc: string): string[] => [
  `cliter/${bc}/`,
  `backend/src/@app/${bc}/`,
  `backend/src/@api/${bc}/`,
  `frontend/src/app/domains/admin/apps/${bc}/`,
];

/** Module of a path, `_bc` for a bounded-context path outside any module, null outside the bounded context. */
const moduleOf = (path: string, bc: string): string | null => {
  const cliterRoot = `cliter/${bc}/`;
  if (path.startsWith(cliterRoot)) {
    const segments = path.slice(cliterRoot.length).split('/');
    const [first, second, third] = segments;
    if (segments.length === 1 && first?.endsWith('.aurora.yaml')) return first.slice(0, -'.aurora.yaml'.length);
    if (first === 'business-rules' && segments.length === 2 && second?.endsWith('.md')) return second.slice(0, -3);
    if (first === 'manual' && segments.length === 3 && third?.endsWith('.md')) return third.slice(0, -3);
    return BC_MODULE;
  }
  const codeRoot = boundedContextRoots(bc)
    .slice(1)
    .find((root) => path.startsWith(root));
  if (codeRoot === undefined) return null;
  const rest = path.slice(codeRoot.length).split('/');
  // A segment with a dot directly under the root is a file of the bounded context, not a module folder.
  return rest.length > 1 || (rest[0] !== undefined && !rest[0].includes('.')) ? rest[0] || BC_MODULE : BC_MODULE;
};

const group = <T>(entries: { module: string; value: T }[], order: (a: T, b: T) => number): Record<string, T[]> => {
  const grouped = new Map<string, T[]>();
  for (const { module, value } of entries) grouped.set(module, [...(grouped.get(module) ?? []), value]);
  return Object.fromEntries(
    [...grouped.entries()].sort(([a], [b]) => compare(a, b)).map(([module, values]) => [module, values.sort(order)]),
  );
};

const filesToTouch = (body: string): string[] => {
  const lines = body.split('\n');
  const start = lines.findIndex((line) => line.trim() === 'Files to touch:');
  if (start === -1) return [];
  const paths: string[] = [];
  for (const line of lines.slice(start + 1)) {
    const item = /^\s*[-*]\s+(.+)$/.exec(line);
    if (item === null) break;
    const path = item[1]?.trim().split(/\s+/)[0]?.replace(/`/g, '');
    if (path) paths.push(path);
  }
  return paths;
};

const readTasks = (repoRoot: string, bc: string): TaskRecord[] => {
  const tasks: TaskRecord[] = [];
  for (const directory of TASK_DIRECTORIES) {
    const absolute = join(repoRoot, directory);
    if (!existsSync(absolute)) continue;
    for (const name of readdirSync(absolute).filter((entry) => entry.endsWith('.md'))) {
      const { data, content } = matter(readFileSync(join(absolute, name), 'utf8'));
      const labels: unknown[] = Array.isArray(data['labels']) ? data['labels'] : [];
      if (!labels.includes(`bc:${bc}`) || typeof data['id'] !== 'string') continue;
      const modules = [
        ...new Set(filesToTouch(content).flatMap((path) => moduleOf(path, bc) ?? [])),
      ];
      tasks.push({
        id: data['id'],
        title: String(data['title'] ?? ''),
        status: String(data['status'] ?? ''),
        file: `${directory}/${name}`,
        modules: modules.length > 0 ? modules : [BC_MODULE],
        documentation: Array.isArray(data['documentation']) ? data['documentation'].map(String) : [],
      });
    }
  }
  return tasks;
};

const parseRules = (module: string, markdown: string): ParsedRule[] => {
  const rules: ParsedRule[] = [];
  const sections = markdown.split(/^(?=## )/m);
  for (const section of sections) {
    const heading = /^## (BR-[A-Z0-9-]+) — (.+)$/m.exec(section.split('\n')[0] ?? '');
    if (heading === null) continue;
    const state = /^\|\s*Estado\s*\|\s*`?(\w+)`?\s*\|/m.exec(section)?.[1] ?? '';
    rules.push({ id: heading[1] ?? '', title: (heading[2] ?? '').trim(), state, module, section: section.trim() });
  }
  return rules;
};

const readRulesAt = (repoRoot: string, bc: string, ref: string | null): ParsedRule[] => {
  const directory = `cliter/${bc}/business-rules/`;
  if (ref === null) {
    const absolute = join(repoRoot, directory);
    if (!existsSync(absolute)) return [];
    return readdirSync(absolute)
      .filter((name) => name.endsWith('.md'))
      .flatMap((name) => parseRules(name.slice(0, -3), readFileSync(join(absolute, name), 'utf8')));
  }
  const names = git(repoRoot, ['ls-tree', '-r', '--name-only', ref, '--', directory])
    .split('\n')
    .filter((name) => name.endsWith('.md'));
  return names.flatMap((name) => parseRules(name.slice(directory.length, -3), git(repoRoot, ['show', `${ref}:${name}`])));
};

const readProcessesAt = (repoRoot: string, bc: string, ref: string | null): CatalogProcess[] => {
  const path = `cliter/${bc}/processes.yaml`;
  if (ref === null) {
    const absolute = join(repoRoot, path);
    return existsSync(absolute) ? parseProcesses(readFileSync(absolute, 'utf8')) : [];
  }
  const present = git(repoRoot, ['ls-tree', '--name-only', ref, '--', path]).trim() !== '';
  return present ? parseProcesses(git(repoRoot, ['show', `${ref}:${path}`])) : [];
};

const rangeProcesses = (repoRoot: string, bc: string, from: string, to: string): DossierProcess[] => {
  const before = new Map(readProcessesAt(repoRoot, bc, from).map((process) => [process.id, process]));
  const after = new Map(readProcessesAt(repoRoot, bc, to).map((process) => [process.id, process]));
  const processes: DossierProcess[] = [];
  for (const id of new Set([...before.keys(), ...after.keys()])) {
    const old = before.get(id);
    const current = after.get(id);
    let change: ProcessChange | null = null;
    if (old === undefined) change = 'added';
    else if (old.status !== 'retired' && (current === undefined || current.status === 'retired')) change = 'retired';
    else if (current !== undefined && JSON.stringify(current) !== JSON.stringify(old)) change = 'changed';
    const process = current ?? old;
    if (change !== null && process !== undefined) processes.push({ ...process, change });
  }
  return processes.sort((a, b) => compare(a.id, b.id));
};

const buildPrds = (tasks: TaskRecord[]): DossierPrd[] => {
  const byPath = new Map<string, string[]>();
  for (const task of tasks) {
    for (const path of task.documentation) byPath.set(path, [...(byPath.get(path) ?? []), task.id]);
  }
  return [...byPath.entries()]
    .sort(([a], [b]) => compare(a, b))
    .map(([path, ids]) => ({ path, tasks: [...new Set(ids)].sort(compareTaskIds) }));
};

const groupTasks = (tasks: TaskRecord[]): Record<string, DossierTask[]> =>
  group(
    tasks.flatMap((task) =>
      task.modules.map((module) => ({
        module,
        value: { id: task.id, title: task.title, status: task.status, file: task.file },
      })),
    ),
    (a, b) => compareTaskIds(a.id, b.id),
  );

const mergedTaskIds = (repoRoot: string, from: string, to: string): Set<string> => {
  const log = git(repoRoot, ['log', '--merges', '--format=%B%x1e', `${from}..${to}`]);
  const ids = new Set<string>();
  for (const message of log.split('\x1e')) {
    for (const match of message.matchAll(/\btask\/(T-\d+)\b/g)) if (match[1]) ids.add(match[1]);
  }
  return ids;
};

const changedFiles = (repoRoot: string, bc: string, from: string, to: string): { path: string; status: FileStatus }[] => {
  const output = git(repoRoot, [
    'diff',
    '--name-status',
    '--no-renames',
    '-z',
    from,
    to,
    '--',
    ...boundedContextRoots(bc),
  ]);
  const parts = output.split('\0');
  const files: { path: string; status: FileStatus }[] = [];
  for (let index = 0; index + 1 < parts.length; index += 2) {
    files.push({ path: parts[index + 1] ?? '', status: (parts[index] ?? 'M') as FileStatus });
  }
  return files;
};

const rangeRules = (repoRoot: string, bc: string, from: string, to: string): Record<string, DossierRule[]> => {
  const before = new Map(readRulesAt(repoRoot, bc, from).map((rule) => [rule.id, rule]));
  const after = new Map(readRulesAt(repoRoot, bc, to).map((rule) => [rule.id, rule]));
  const entries: { module: string; value: DossierRule }[] = [];
  for (const id of new Set([...before.keys(), ...after.keys()])) {
    const old = before.get(id);
    const current = after.get(id);
    let change: RuleChange | null = null;
    if (old === undefined) change = 'added';
    else if (old.state === 'active' && (current === undefined || current.state === 'derogated')) change = 'derogated';
    else if (current !== undefined && current.section !== old.section) change = 'changed';
    const rule = current ?? old;
    if (change !== null && rule !== undefined) {
      entries.push({ module: rule.module, value: { id, title: rule.title, change } });
    }
  }
  return group(entries, (a, b) => compare(a.id, b.id));
};

export const buildDossier = ({ repoRoot, bc, range }: BuildDossierOptions): Dossier => {
  const allTasks = readTasks(repoRoot, bc);

  if (range === undefined) {
    const paths = git(repoRoot, ['ls-files', '-z', '--', ...boundedContextRoots(bc)])
      .split('\0')
      .filter((path) => path !== '');
    return {
      bc,
      range: null,
      files: group(
        paths.flatMap((path) => {
          const module = moduleOf(path, bc);
          return module === null ? [] : [{ module, value: { path } }];
        }),
        (a, b) => compare(a.path, b.path),
      ),
      tasks: groupTasks(allTasks),
      prds: buildPrds(allTasks),
      rules: group(
        readRulesAt(repoRoot, bc, null)
          .filter((rule) => rule.state === 'active')
          .map((rule) => ({ module: rule.module, value: { id: rule.id, title: rule.title } })),
        (a, b) => compare(a.id, b.id),
      ),
      processes: readProcessesAt(repoRoot, bc, null).sort((a, b) => compare(a.id, b.id)),
    };
  }

  const merged = mergedTaskIds(repoRoot, range.from, range.to);
  const tasks = allTasks.filter((task) => task.status === 'Done' && merged.has(task.id));
  const commitDate = (ref: string): string => git(repoRoot, ['log', '-1', '--format=%cI', ref]).trim();
  return {
    bc,
    range: { ...range, fromDate: commitDate(range.from), toDate: commitDate(range.to) },
    files: group(
      changedFiles(repoRoot, bc, range.from, range.to).flatMap(({ path, status }) => {
        const module = moduleOf(path, bc);
        return module === null ? [] : [{ module, value: { path, status } }];
      }),
      (a, b) => compare(a.path, b.path),
    ),
    tasks: groupTasks(tasks),
    prds: buildPrds(tasks),
    rules: rangeRules(repoRoot, bc, range.from, range.to),
    processes: rangeProcesses(repoRoot, bc, range.from, range.to),
  };
};

const isMain = process.argv[1] !== undefined && resolve(process.argv[1]) === fileURLToPath(import.meta.url);

if (isMain) {
  const [bc, rangeArgument] = process.argv.slice(2);
  if (bc === undefined) {
    console.error('Usage: tsx scripts/manual/dossier.ts <bc> [<vA>..<vB>]');
    process.exit(1);
  }
  const [from, to] = rangeArgument?.split('..') ?? [];
  if (rangeArgument !== undefined && (!from || !to)) {
    console.error(`Invalid range "${rangeArgument}", expected <vA>..<vB>`);
    process.exit(1);
  }
  const repoRoot = resolve(fileURLToPath(import.meta.url), '../../..');
  const range = from && to ? { from, to } : undefined;
  try {
    console.log(JSON.stringify(buildDossier({ repoRoot, bc, range }), null, 2));
  } catch (error: unknown) {
    console.error(error instanceof Error ? error.message : error);
    process.exit(1);
  }
}
