/**
 * Builds the evidence dossier of one bounded context, grouped by module, as JSON.
 *
 * It lists the sources of the bounded context: tracked files, tasks, PRDs, active business rules
 * and processes. Same repository state and arguments, same bytes.
 *
 * Run: pnpm manual:dossier <bc>
 */
import { execFileSync } from 'node:child_process';
import { existsSync, readdirSync, readFileSync } from 'node:fs';
import { join, resolve } from 'node:path';
import { fileURLToPath } from 'node:url';
import matter from 'gray-matter';
import { parse as parseYaml } from 'yaml';
import { parseProcesses, type CatalogProcess, type CatalogProcessStep } from '../processes/catalog';

/** Pseudo-module for files and tasks that belong to the bounded context but to no module. */
const BC_MODULE = '_bc';

const MODULE_FILE_SUFFIX = '.module.yaml';

export interface DossierFile {
  path: string;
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
}

export interface Dossier {
  bc: string;
  files: Record<string, DossierFile[]>;
  tasks: Record<string, DossierTask[]>;
  prds: DossierPrd[];
  rules: Record<string, DossierRule[]>;
  processes: DossierProcess[];
}

/** A process step with the screen route of its guided action; null when the bounded context does not declare the action. */
export interface DossierProcessStep extends CatalogProcessStep {
  route: string | null;
}

export interface DossierProcess extends Omit<CatalogProcess, 'steps'> {
  steps: DossierProcessStep[];
}

export interface BuildDossierOptions {
  repoRoot: string;
  bc: string;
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
}

const TASK_DIRECTORIES = ['.backlog/tasks', '.backlog/archive/tasks', '.backlog/completed'];

const git = (repoRoot: string, args: string[]): string =>
  execFileSync('git', args, { cwd: repoRoot, encoding: 'utf8', maxBuffer: 256 * 1024 * 1024 });

const compare = (a: string, b: string): number => (a < b ? -1 : a > b ? 1 : 0);

const taskNumber = (id: string): number => Number(id.replace(/\D/g, ''));

const compareTaskIds = (a: string, b: string): number => taskNumber(a) - taskNumber(b) || compare(a, b);

const boundedContextRoots = (bc: string): string[] => [
  `blueprint/${bc}/`,
  `backend/src/@app/${bc}/`,
  `backend/src/@api/${bc}/`,
  `frontend/src/app/domains/admin/apps/${bc}/`,
];

/** Module of a path, `_bc` for a bounded-context path outside any module, null outside the bounded context. */
const moduleOf = (path: string, bc: string): string | null => {
  const blueprintRoot = `blueprint/${bc}/`;
  if (path.startsWith(blueprintRoot)) {
    const segments = path.slice(blueprintRoot.length).split('/');
    const [first, second, third] = segments;
    if (segments.length === 1 && first?.endsWith(MODULE_FILE_SUFFIX)) {
      return first.slice(0, -MODULE_FILE_SUFFIX.length);
    }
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
    rules.push({ id: heading[1] ?? '', title: (heading[2] ?? '').trim(), state, module });
  }
  return rules;
};

const readRules = (repoRoot: string, bc: string): ParsedRule[] => {
  const absolute = join(repoRoot, `blueprint/${bc}/business-rules/`);
  if (!existsSync(absolute)) return [];
  return readdirSync(absolute)
    .filter((name) => name.endsWith('.md'))
    .flatMap((name) => parseRules(name.slice(0, -3), readFileSync(join(absolute, name), 'utf8')));
};

/** Route of every guided action declared in `blueprint/<bc>/actions.yaml`, by action id. */
const readActionRoutes = (repoRoot: string, bc: string): Map<string, string> => {
  const absolute = join(repoRoot, `blueprint/${bc}/actions.yaml`);
  const routes = new Map<string, string>();
  if (!existsSync(absolute)) return routes;
  const document: unknown = parseYaml(readFileSync(absolute, 'utf8'));
  if (!Array.isArray(document)) return routes;
  for (const action of document as unknown[]) {
    if (typeof action !== 'object' || action === null) continue;
    const { id, route } = action as Record<string, unknown>;
    if (typeof id === 'string' && typeof route === 'string') routes.set(id, route);
  }
  return routes;
};

const readProcesses = (repoRoot: string, bc: string): DossierProcess[] => {
  const absolute = join(repoRoot, `blueprint/${bc}/processes.yaml`);
  if (!existsSync(absolute)) return [];
  const routes = readActionRoutes(repoRoot, bc);
  return parseProcesses(readFileSync(absolute, 'utf8')).map((process) => ({
    ...process,
    steps: process.steps.map((step) => ({ ...step, route: routes.get(step.action) ?? null })),
  }));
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

export const buildDossier = ({ repoRoot, bc }: BuildDossierOptions): Dossier => {
  const tasks = readTasks(repoRoot, bc);
  const paths = git(repoRoot, ['ls-files', '-z', '--', ...boundedContextRoots(bc)])
    .split('\0')
    .filter((path) => path !== '');
  return {
    bc,
    files: group(
      paths.flatMap((path) => {
        const module = moduleOf(path, bc);
        return module === null ? [] : [{ module, value: { path } }];
      }),
      (a, b) => compare(a.path, b.path),
    ),
    tasks: groupTasks(tasks),
    prds: buildPrds(tasks),
    rules: group(
      readRules(repoRoot, bc)
        .filter((rule) => rule.state === 'active')
        .map((rule) => ({ module: rule.module, value: { id: rule.id, title: rule.title } })),
      (a, b) => compare(a.id, b.id),
    ),
    processes: readProcesses(repoRoot, bc).sort((a, b) => compare(a.id, b.id)),
  };
};

const isMain = process.argv[1] !== undefined && resolve(process.argv[1]) === fileURLToPath(import.meta.url);

if (isMain) {
  const [bc] = process.argv.slice(2);
  if (bc === undefined) {
    console.error('Usage: tsx scripts/manual/dossier.ts <bc>');
    process.exit(1);
  }
  const repoRoot = resolve(fileURLToPath(import.meta.url), '../../..');
  try {
    console.log(JSON.stringify(buildDossier({ repoRoot, bc }), null, 2));
  } catch (error: unknown) {
    console.error(error instanceof Error ? error.message : error);
    process.exit(1);
  }
}
