/**
 * Validates every `blueprint/<bc>/processes.yaml` (the business-process catalog of a bounded context):
 * schema first, then references to the navigation tree and to the business-rules index.
 * A bounded context without the file declares nothing.
 */
import { existsSync, readdirSync, readFileSync } from 'node:fs';
import { join, resolve } from 'node:path';
import { fileURLToPath } from 'node:url';
import { parse as parseYaml } from 'yaml';
import { findRepoRoot } from '../_catalog-runtime/repo-root';
import { readNavigationTree } from '../manual/compile';
import { STATUSES } from './catalog';

export interface RawProcessFile {
  bc: string;
  /** Repo-relative path, only used to name the file in error lines. */
  file: string;
  document: unknown;
}

export interface ReferenceContext {
  /** Every url of the navigation tree, e.g. `/iam/role`. */
  navigationUrls: ReadonlySet<string>;
  /** `byId` of `blueprint/business-rules-index.json`. */
  rulesById: Readonly<Record<string, { state?: string }>>;
}

export interface CatalogResult {
  files: number;
  errors: string[];
}

const PROCESS_KEYS = ['id', 'goal', 'steps', 'rules', 'status'];
const STEP_KEYS = ['screen', 'optional'];
const KEBAB_CASE = /^[a-z0-9]+(-[a-z0-9]+)*$/;

const isRecord = (value: unknown): value is Record<string, unknown> =>
  typeof value === 'object' && value !== null && !Array.isArray(value);

const isNonEmptyString = (value: unknown): value is string => typeof value === 'string' && value.trim() !== '';

const processLabel = (process: Record<string, unknown>, index: number): string =>
  isNonEmptyString(process.id) ? process.id : `#${index + 1}`;

export const validateSchema = (file: string, document: unknown): string[] => {
  const errors: string[] = [];

  if (!isRecord(document)) return [`${file}: the file must be a mapping with the key "processes"`];
  for (const key of Object.keys(document)) {
    if (key !== 'processes') errors.push(`${file}: unknown top-level key "${key}"`);
  }
  if (!Array.isArray(document.processes)) {
    errors.push(`${file}: "processes" must be a list`);
    return errors;
  }

  document.processes.forEach((process: unknown, index) => {
    if (!isRecord(process)) {
      errors.push(`${file}: process #${index + 1} must be a mapping`);
      return;
    }
    const at = `${file}: process "${processLabel(process, index)}"`;

    for (const key of Object.keys(process)) {
      if (!PROCESS_KEYS.includes(key)) errors.push(`${at}: unknown key "${key}"`);
    }
    for (const key of PROCESS_KEYS) {
      if (!(key in process)) errors.push(`${at}: missing key "${key}"`);
    }

    if ('id' in process && !(isNonEmptyString(process.id) && KEBAB_CASE.test(process.id))) {
      errors.push(`${at}: "id" must be kebab-case`);
    }
    if ('goal' in process && !isNonEmptyString(process.goal)) {
      errors.push(`${at}: "goal" must be a non-empty string`);
    }
    if ('status' in process && !STATUSES.includes(process.status as string)) {
      errors.push(`${at}: "status" must be one of ${STATUSES.join(' | ')}`);
    }
    if ('rules' in process && !(Array.isArray(process.rules) && process.rules.every((rule) => typeof rule === 'string'))) {
      errors.push(`${at}: "rules" must be a list of strings`);
    }

    if ('steps' in process) {
      if (!Array.isArray(process.steps) || process.steps.length === 0) {
        errors.push(`${at}: "steps" must be a non-empty list`);
      } else {
        process.steps.forEach((step: unknown, stepIndex) => {
          const stepAt = `${at}: step #${stepIndex + 1}`;
          if (!isRecord(step)) {
            errors.push(`${stepAt} must be a mapping`);
            return;
          }
          for (const key of Object.keys(step)) {
            if (!STEP_KEYS.includes(key)) errors.push(`${stepAt}: unknown key "${key}"`);
          }
          if (!isNonEmptyString(step.screen)) errors.push(`${stepAt}: "screen" is required`);
          if ('optional' in step && typeof step.optional !== 'boolean') {
            errors.push(`${stepAt}: "optional" must be a boolean`);
          }
        });
      }
    }
  });

  return errors;
};

/** Expects documents that already passed `validateSchema`; shapes it cannot read are skipped. */
export const validateReferences = (files: readonly RawProcessFile[], context: ReferenceContext): string[] => {
  const errors: string[] = [];

  for (const { bc, file, document } of files) {
    const processes = isRecord(document) && Array.isArray(document.processes) ? document.processes : [];
    const firstSeen = new Map<string, number>();

    processes.forEach((process: unknown, index) => {
      if (!isRecord(process)) return;
      const label = processLabel(process, index);
      const at = `${file}: process "${label}"`;

      if (isNonEmptyString(process.id)) {
        const previous = firstSeen.get(process.id);
        if (previous === undefined) firstSeen.set(process.id, index);
        else errors.push(`${at}: duplicate id, declared by entries #${previous + 1} and #${index + 1}`);
      }

      for (const step of Array.isArray(process.steps) ? process.steps : []) {
        if (!isRecord(step) || typeof step.screen !== 'string') continue;
        const [stepBc, module, ...rest] = step.screen.split('.');
        const shaped = stepBc === bc && module && rest.length === 0;
        // Only an active process must be backed by a screen that exists; a planned one precedes it
        // and a retired one outlives it.
        const known = shaped && (process.status !== 'active' || context.navigationUrls.has(`/${bc}/${module}`));
        if (!known) errors.push(`${at}: screen "${step.screen}" is not a module of the "${bc}" navigation tree`);
      }

      for (const rule of Array.isArray(process.rules) ? process.rules : []) {
        if (typeof rule !== 'string') continue;
        const entry = context.rulesById[rule];
        if (!entry) errors.push(`${at}: rule "${rule}" is not in the business-rules index`);
        else if (entry.state === 'derogated' && process.status === 'active') errors.push(`${at}: rule "${rule}" is derogated`);
      }
    });
  }

  return errors;
};

export const validateCatalog = (options: ReferenceContext & { blueprintDir: string }): CatalogResult => {
  const { blueprintDir, ...context } = options;
  const errors: string[] = [];
  const parsed: RawProcessFile[] = [];

  const bcs = readdirSync(blueprintDir, { withFileTypes: true })
    .filter((entry) => entry.isDirectory())
    .map((entry) => entry.name)
    .sort();

  for (const bc of bcs) {
    const path = join(blueprintDir, bc, 'processes.yaml');
    if (!existsSync(path)) continue;
    const file = `blueprint/${bc}/processes.yaml`;
    let document: unknown;
    try {
      document = parseYaml(readFileSync(path, 'utf8'));
    } catch (error) {
      errors.push(`${file}: invalid YAML: ${error instanceof Error ? error.message.split('\n')[0] : String(error)}`);
      parsed.push({ bc, file, document: undefined });
      continue;
    }
    const schemaErrors = validateSchema(file, document);
    errors.push(...schemaErrors);
    parsed.push({ bc, file, document: schemaErrors.length === 0 ? document : undefined });
  }

  errors.push(...validateReferences(parsed, context));
  return { files: parsed.length, errors };
};

const isMain = process.argv[1] !== undefined && resolve(process.argv[1]) === fileURLToPath(import.meta.url);

if (isMain) {
  const repoRoot = findRepoRoot(fileURLToPath(new URL('.', import.meta.url)));
  const navigationUrls = new Set(
    readNavigationTree(join(repoRoot, 'frontend/src/app/domains/admin/navigation-data.ts')).map((entry) => entry.url),
  );
  const index = JSON.parse(readFileSync(join(repoRoot, 'blueprint/business-rules-index.json'), 'utf8')) as {
    byId: ReferenceContext['rulesById'];
  };
  const { files, errors } = validateCatalog({ blueprintDir: join(repoRoot, 'blueprint'), navigationUrls, rulesById: index.byId });

  if (errors.length > 0) {
    for (const error of errors) console.error(error);
    process.exit(1);
  }
  console.log(`Processes validated: ${files} file(s)`);
}
