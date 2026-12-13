/**
 * Validates every `blueprint/<bc>/processes.yaml` (the business-process catalog of a bounded context):
 * schema first, then references to the guided actions of the bounded context and to the business-rules index.
 * A bounded context without the file declares nothing.
 */
import { existsSync, readdirSync, readFileSync } from 'node:fs';
import { join, resolve } from 'node:path';
import { fileURLToPath } from 'node:url';
import { parse as parseYaml } from 'yaml';
import { findRepoRoot } from '../_catalog-runtime/repo-root';
import { STATUSES } from './catalog';

export interface RawProcessFile {
  bc: string;
  /** Repo-relative path, only used to name the file in error lines. */
  file: string;
  document: unknown;
}

export interface ReferenceContext {
  /** The ids declared in `blueprint/<bc>/actions.yaml`, per bounded context; a bounded context without the file has no entry. */
  actionIdsByBc: ReadonlyMap<string, ReadonlySet<string>>;
  /** `byId` of `blueprint/business-rules-index.json`. */
  rulesById: Readonly<Record<string, { state?: string }>>;
}

export interface CatalogResult {
  files: number;
  errors: string[];
}

const PROCESS_KEYS = ['id', 'goal', 'steps', 'rules', 'status'];
const STEP_KEYS = ['action', 'optional'];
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
            if (key === 'screen') {
              errors.push(
                `${stepAt}: "screen" was replaced by "action: <id>", the id of a guided action of blueprint/<bc>/actions.yaml`,
              );
            } else if (!STEP_KEYS.includes(key)) {
              errors.push(`${stepAt}: unknown key "${key}"`);
            }
          }
          // A step that only has the removed "screen" already got the migration error above.
          const onlyScreen = 'screen' in step && !('action' in step);
          if (!onlyScreen && !(isNonEmptyString(step.action) && KEBAB_CASE.test(step.action))) {
            errors.push(`${stepAt}: "action" must be a kebab-case guided action id`);
          }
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
        if (!isRecord(step) || typeof step.action !== 'string') continue;
        // Only an active process must be backed by an action that exists; a planned one precedes it
        // (an action needs its screen first) and a retired one outlives it.
        if (process.status === 'active' && !context.actionIdsByBc.get(bc)?.has(step.action)) {
          errors.push(`${at}: action "${step.action}" is not declared in blueprint/${bc}/actions.yaml`);
        }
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

/**
 * The ids of `blueprint/<bc>/actions.yaml` per bounded context. Only reads ids: the shape of an action
 * is validated by `manual:compile`, so a file that is not a list yields no ids here.
 */
export const readActionIds = (blueprintDir: string): Map<string, Set<string>> => {
  const idsByBc = new Map<string, Set<string>>();
  for (const entry of readdirSync(blueprintDir, { withFileTypes: true })) {
    const path = join(blueprintDir, entry.name, 'actions.yaml');
    if (!entry.isDirectory() || !existsSync(path)) continue;
    const document: unknown = parseYaml(readFileSync(path, 'utf8'));
    const ids = Array.isArray(document)
      ? document.flatMap((action: unknown) => (isRecord(action) && typeof action.id === 'string' ? [action.id] : []))
      : [];
    idsByBc.set(entry.name, new Set(ids));
  }
  return idsByBc;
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
  const blueprintDir = join(repoRoot, 'blueprint');
  const actionIdsByBc = readActionIds(blueprintDir);
  const index = JSON.parse(readFileSync(join(repoRoot, 'blueprint/business-rules-index.json'), 'utf8')) as {
    byId: ReferenceContext['rulesById'];
  };
  const { files, errors } = validateCatalog({ blueprintDir, actionIdsByBc, rulesById: index.byId });

  if (errors.length > 0) {
    for (const error of errors) console.error(error);
    process.exit(1);
  }
  console.log(`Processes validated: ${files} file(s)`);
}
