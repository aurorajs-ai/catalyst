/**
 * Contract of `blueprint/packages/<package>.yaml`: the hand-written manifest of an installable package.
 * Pure and deterministic: the validator receives already-parsed content and does no I/O. The manifest
 * declares data only; there is no field for hooks, scripts or code, and an unknown field is an error.
 */

import { toCamelCase, toPascalCase } from '../utils/string-utils.ts';

/** Folder of `blueprint/` that holds the manifests; it is not a bounded context. */
export const PACKAGE_MANIFESTS_FOLDER = 'packages';

export interface PackageManifestHalf {
  /** npm dependencies the half adds, each pinned to an exact version. */
  dependencies: Record<string, string>;
  /** Copy paths relative to the half's workspace (`backend/` or `frontend/`); empty means not installed. */
  paths: string[];
}

/** A named symbol and the barrel specifier that exports it. */
export interface PackageManifestSymbol {
  from: string;
  name: string;
}

/** A module of a bounded context; `customFields` also registers its custom-field-value aggregate. */
export interface PackageManifestAggregate {
  customFields: boolean;
  name: string;
}

export interface PackageManifestOneRelation {
  from: string;
  one: string;
  to: string;
}

export interface PackageManifestRelationThrough {
  from: string;
  table: string;
  to: string;
}

export interface PackageManifestManyRelation {
  from: string;
  many: string;
  /** Absent for a to-many relation that joins on a column of the target, with no pivot table. */
  through?: PackageManifestRelationThrough;
  to: string;
}

export type PackageManifestRelation =
  | PackageManifestManyRelation
  | PackageManifestOneRelation;

export interface PackageManifestBridgeProvider {
  /** Present when the adapter lives in the consumer's `@bridges/` and `BridgesModule` provides it. */
  adapter?: PackageManifestSymbol;
  /** Stem of `src/@bridges/providers/<name>.bridge.ts`; the exported constant is `camel(name) + 'Bridge'`. */
  name: string;
  token: PackageManifestSymbol;
}

export interface PackageManifestBridges {
  /** Bounded contexts whose module `BridgesModule` imports. */
  imports: string[];
  providers: PackageManifestBridgeProvider[];
}

export interface PackageManifestBackendHalf extends PackageManifestHalf {
  /** Per bounded context, the modules whose aggregates the Drizzle and field-schema aggregators register. */
  aggregates: Record<string, PackageManifestAggregate[]>;
  bridges: PackageManifestBridges;
  /** Bounded contexts whose module `AppModule` imports. */
  modules: string[];
  /** File stems under `src/@config/bullmq/` the queue barrel exports. */
  queues: string[];
  /** Cross-BC relations per owning schema key, per relation label. */
  relations: Record<string, Record<string, PackageManifestRelation>>;
}

export interface PackageManifestBinding {
  /** Imported from the app's `domains/admin/apps/<bc>/` tree, as written in a file under `src/app/`. */
  adapter: PackageManifestSymbol;
  /** A framework port, imported from `@aurora*` (HR-PORTS-001). */
  token: PackageManifestSymbol;
}

export interface PackageManifestNavigation {
  navMain: string[];
  projects: string[];
}

export interface PackageManifestFrontendHalf extends PackageManifestHalf {
  bindings: PackageManifestBinding[];
  navigation: PackageManifestNavigation;
  /** Bounded contexts whose lazy route the admin routes register. */
  routes: string[];
  /** Bounded contexts whose `<bc>WidgetProviders` the widget providers aggregate. */
  widgets: string[];
}

/** `framework` ships in the public CLI; `framework-solution` is published to its own private repository. */
export const PACKAGE_KINDS = ['framework', 'framework-solution'] as const;

export type PackageKind = (typeof PACKAGE_KINDS)[number];

export interface PackageManifest {
  backend: PackageManifestBackendHalf;
  /**
   * `.env` keys the package needs, applied after the merge: a value is a development default written
   * when the key is absent; `null` is a required key with no valid default, only reported when missing.
   */
  env: Record<string, null | string>;
  frontend: PackageManifestFrontendHalf;
  kind: PackageKind;
  label: string;
  name: string;
  /** Names of the packages that must be installed with this one; never version ranges. */
  requires: string[];
  /** Git URL of the private repository; declared by a `framework-solution` and by no other kind. */
  repository?: string;
}

export interface PackageManifestSource {
  /** Parsed YAML, untrusted until validated. */
  content: unknown;
  /** Manifest location, used only to name it in errors. */
  file: string;
}

export class PackageManifestError extends Error {
  readonly problems: string[];

  constructor(problems: string[]) {
    super(
      `Invalid package manifest(s):\n${problems.map((problem) => `  - ${problem}`).join('\n')}`,
    );
    this.problems = problems;
    this.name = 'PackageManifestError';
  }
}

const MANIFEST_FIELDS = new Set([
  'backend',
  'env',
  'frontend',
  'kind',
  'label',
  'name',
  'repository',
  'requires',
]);
const FRONTEND_FIELDS = new Set([
  'bindings',
  'dependencies',
  'navigation',
  'paths',
  'routes',
  'widgets',
]);
const NAVIGATION_SECTIONS = ['navMain', 'projects'] as const;
const FRONTEND_APPS_ROOT = 'src/app/domains/admin/apps';
const OWNED_FRONTEND_BOUNDED_CONTEXT = /^src\/app\/domains\/admin\/apps\/([^/]+)/;
const BACKEND_FIELDS = new Set([
  'aggregates',
  'bridges',
  'dependencies',
  'modules',
  'paths',
  'queues',
  'relations',
]);
const ADAPTERS_BARREL_SUFFIX = '/adapters/index.js';
const OWNED_BOUNDED_CONTEXT = /^src\/@(?:api|app)\/([^/]+)/;
const EXACT_VERSION = /^\d+\.\d+\.\d+(?:-[\dA-Za-z.-]+)?(?:\+[\dA-Za-z.-]+)?$/;

function isRecord(value: unknown): value is Record<string, unknown> {
  return typeof value === 'object' && value !== null && !Array.isArray(value);
}

function isNonEmptyString(value: unknown): value is string {
  return typeof value === 'string' && value.length > 0;
}

function fileStem(file: string): string {
  const base = file.slice(file.lastIndexOf('/') + 1);

  return base.replace(/\.ya?ml$/, '');
}

function readHalf(
  half: unknown,
  halfName: 'backend' | 'frontend',
  at: (field: string) => string,
  problems: string[],
): PackageManifestHalf {
  const result: PackageManifestHalf = { dependencies: {}, paths: [] };

  if (half === undefined) return result;

  if (!isRecord(half)) {
    problems.push(`${at(halfName)}: must be a mapping`);

    return result;
  }

  const knownFields = halfName === 'backend' ? BACKEND_FIELDS : FRONTEND_FIELDS;

  for (const key of Object.keys(half)) {
    if (!knownFields.has(key))
      problems.push(`${at(`${halfName}.${key}`)}: unknown field`);
  }

  const { dependencies, paths } = half;

  if (paths !== undefined) {
    if (
      Array.isArray(paths) &&
      paths.every((entry) => isNonEmptyString(entry))
    ) {
      result.paths = paths as string[];
    } else {
      problems.push(
        `${at(`${halfName}.paths`)}: must be a list of non-empty strings`,
      );
    }
  }

  if (dependencies !== undefined) {
    if (isRecord(dependencies)) {
      for (const [dependency, version] of Object.entries(dependencies)) {
        if (typeof version === 'string' && EXACT_VERSION.test(version)) {
          result.dependencies[dependency] = version;
        } else {
          problems.push(
            `${at(`${halfName}.dependencies.${dependency}`)}: "${String(version)}" is not an exact version (expected x.y.z)`,
          );
        }
      }
    } else {
      problems.push(
        `${at(`${halfName}.dependencies`)}: must be a mapping of package to exact version`,
      );
    }
  }

  return result;
}

function readStringList(
  value: unknown,
  field: string,
  at: (field: string) => string,
  problems: string[],
): string[] {
  if (value === undefined) return [];

  if (Array.isArray(value) && value.every((entry) => isNonEmptyString(entry)))
    return value as string[];

  problems.push(`${at(field)}: must be a list of non-empty strings`);

  return [];
}

function readSymbol(
  value: unknown,
  field: string,
  at: (field: string) => string,
  problems: string[],
): PackageManifestSymbol | undefined {
  if (!isRecord(value)) {
    problems.push(`${at(field)}: must be a mapping {name, from}`);

    return undefined;
  }

  for (const key of Object.keys(value)) {
    if (key !== 'name' && key !== 'from')
      problems.push(`${at(`${field}.${key}`)}: unknown field`);
  }

  if (!isNonEmptyString(value.name) || !isNonEmptyString(value.from)) {
    problems.push(`${at(field)}: name and from are required non-empty strings`);

    return undefined;
  }

  return { from: value.from, name: value.name };
}

function readAggregates(
  value: unknown,
  at: (field: string) => string,
  problems: string[],
): Record<string, PackageManifestAggregate[]> {
  const result: Record<string, PackageManifestAggregate[]> = {};

  if (value === undefined) return result;

  if (!isRecord(value)) {
    problems.push(
      `${at('backend.aggregates')}: must be a mapping of bounded context to modules`,
    );

    return result;
  }

  for (const [boundedContext, entries] of Object.entries(value)) {
    const field = `backend.aggregates.${boundedContext}`;

    if (!Array.isArray(entries)) {
      problems.push(`${at(field)}: must be a list of modules`);
      continue;
    }

    const modules: PackageManifestAggregate[] = [];

    for (const entry of entries) {
      if (isNonEmptyString(entry)) {
        modules.push({ customFields: false, name: entry });
      } else if (isRecord(entry)) {
        for (const key of Object.keys(entry)) {
          if (key !== 'name' && key !== 'customFields')
            problems.push(`${at(field)}: unknown field "${key}" in an entry`);
        }

        if (!isNonEmptyString(entry.name)) {
          problems.push(`${at(field)}: an entry requires a non-empty name`);
        } else if (
          entry.customFields !== undefined &&
          entry.customFields !== true
        ) {
          problems.push(
            `${at(field)}: customFields of "${entry.name}" must be true when declared`,
          );
        } else {
          modules.push({
            customFields: entry.customFields === true,
            name: entry.name,
          });
        }
      } else {
        problems.push(
          `${at(field)}: an entry must be a module name or {name, customFields: true}`,
        );
      }
    }

    result[boundedContext] = modules;
  }

  return result;
}

const RELATION_COLUMN_FIELDS = ['from', 'to'] as const;

function readRelation(
  value: unknown,
  field: string,
  at: (field: string) => string,
  problems: string[],
): PackageManifestRelation | undefined {
  if (!isRecord(value)) {
    problems.push(
      `${at(field)}: must be a mapping {one|many, from, to}, never a code expression`,
    );

    return undefined;
  }

  const isOne = value.one !== undefined;
  const isMany = value.many !== undefined;
  const allowed = new Set(['from', isOne ? 'one' : 'many', 'to']);

  if (isMany) allowed.add('through');

  if (isOne === isMany) {
    problems.push(`${at(field)}: declare exactly one of "one" or "many"`);

    return undefined;
  }

  let valid = true;

  for (const key of Object.keys(value)) {
    if (!allowed.has(key)) {
      problems.push(`${at(field)}: unknown field "${key}"`);
      valid = false;
    }
  }

  const target = isOne ? value.one : value.many;

  for (const [label, content] of [
    ['one|many', target],
    ['from', value.from],
    ['to', value.to],
  ] as const) {
    if (!isNonEmptyString(content)) {
      problems.push(`${at(field)}: "${label}" is required, a non-empty string`);
      valid = false;
    }
  }

  let through: PackageManifestRelationThrough | undefined;

  if (isMany && value.through !== undefined) {
    const raw = value.through;

    if (
      isRecord(raw) &&
      isNonEmptyString(raw.table) &&
      isNonEmptyString(raw.from) &&
      isNonEmptyString(raw.to) &&
      Object.keys(raw).every(
        (key) => key === 'table' || RELATION_COLUMN_FIELDS.includes(key as 'from' | 'to'),
      )
    ) {
      through = { from: raw.from, table: raw.table, to: raw.to };
    } else {
      problems.push(`${at(field)}: "through" must be a mapping {table, from, to}`);
      valid = false;
    }
  }

  if (!valid) return undefined;

  const base = { from: value.from as string, to: value.to as string };

  return isOne
    ? { ...base, one: value.one as string }
    : { ...base, many: value.many as string, ...(through ? { through } : {}) };
}

function readRelations(
  value: unknown,
  at: (field: string) => string,
  problems: string[],
): Record<string, Record<string, PackageManifestRelation>> {
  const result: Record<string, Record<string, PackageManifestRelation>> = {};

  if (value === undefined) return result;

  if (!isRecord(value)) {
    problems.push(
      `${at('backend.relations')}: must be a mapping of schema key to relations`,
    );

    return result;
  }

  for (const [ownerKey, labels] of Object.entries(value)) {
    if (!isRecord(labels)) {
      problems.push(
        `${at(`backend.relations.${ownerKey}`)}: must be a mapping of label to relation`,
      );
      continue;
    }

    result[ownerKey] = {};

    for (const [label, relation] of Object.entries(labels)) {
      const read = readRelation(
        relation,
        `backend.relations.${ownerKey}.${label}`,
        at,
        problems,
      );

      if (read) result[ownerKey][label] = read;
    }
  }

  return result;
}

function readBridges(
  value: unknown,
  at: (field: string) => string,
  problems: string[],
): PackageManifestBridges {
  const result: PackageManifestBridges = { imports: [], providers: [] };

  if (value === undefined) return result;

  if (!isRecord(value)) {
    problems.push(`${at('backend.bridges')}: must be a mapping`);

    return result;
  }

  for (const key of Object.keys(value)) {
    if (key !== 'imports' && key !== 'providers')
      problems.push(`${at(`backend.bridges.${key}`)}: unknown field`);
  }

  result.imports = readStringList(
    value.imports,
    'backend.bridges.imports',
    at,
    problems,
  );

  if (value.providers === undefined) return result;

  if (!Array.isArray(value.providers)) {
    problems.push(`${at('backend.bridges.providers')}: must be a list`);

    return result;
  }

  const field = 'backend.bridges.providers';

  for (const entry of value.providers) {
    if (!isRecord(entry)) {
      problems.push(`${at(field)}: an entry must be a mapping`);
      continue;
    }

    for (const key of Object.keys(entry)) {
      if (key !== 'name' && key !== 'token' && key !== 'adapter')
        problems.push(`${at(field)}: unknown field "${key}" in a provider`);
    }

    const label = isNonEmptyString(entry.name) ? entry.name : '?';

    if (!isNonEmptyString(entry.name))
      problems.push(`${at(field)}: a provider requires a non-empty name`);

    const token = readSymbol(entry.token, `${field}[${label}].token`, at, problems);
    const adapter =
      entry.adapter === undefined
        ? undefined
        : readSymbol(entry.adapter, `${field}[${label}].adapter`, at, problems);

    if (isNonEmptyString(entry.name) && token) {
      result.providers.push({
        ...(adapter ? { adapter } : {}),
        name: entry.name,
        token,
      });
    }
  }

  return result;
}

function readBackendHalf(
  half: unknown,
  at: (field: string) => string,
  problems: string[],
): PackageManifestBackendHalf {
  const base = readHalf(half, 'backend', at, problems);
  const fields = isRecord(half) ? half : {};

  return {
    ...base,
    aggregates: readAggregates(fields.aggregates, at, problems),
    bridges: readBridges(fields.bridges, at, problems),
    modules: readStringList(fields.modules, 'backend.modules', at, problems),
    queues: readStringList(fields.queues, 'backend.queues', at, problems),
    relations: readRelations(fields.relations, at, problems),
  };
}

function readNavigation(
  value: unknown,
  at: (field: string) => string,
  problems: string[],
): PackageManifestNavigation {
  const result: PackageManifestNavigation = { navMain: [], projects: [] };

  if (value === undefined) return result;

  if (!isRecord(value)) {
    problems.push(
      `${at('frontend.navigation')}: must be a mapping of section (projects, navMain) to bounded contexts`,
    );

    return result;
  }

  for (const key of Object.keys(value)) {
    if (!(NAVIGATION_SECTIONS as readonly string[]).includes(key))
      problems.push(`${at(`frontend.navigation.${key}`)}: unknown section`);
  }

  for (const section of NAVIGATION_SECTIONS) {
    result[section] = readStringList(
      value[section],
      `frontend.navigation.${section}`,
      at,
      problems,
    );
  }

  return result;
}

function readBindings(
  value: unknown,
  at: (field: string) => string,
  problems: string[],
): PackageManifestBinding[] {
  const result: PackageManifestBinding[] = [];
  const field = 'frontend.bindings';

  if (value === undefined) return result;

  if (!Array.isArray(value)) {
    problems.push(`${at(field)}: must be a list`);

    return result;
  }

  for (const entry of value) {
    if (!isRecord(entry)) {
      problems.push(`${at(field)}: an entry must be a mapping {token, adapter}`);
      continue;
    }

    for (const key of Object.keys(entry)) {
      if (key !== 'token' && key !== 'adapter')
        problems.push(`${at(field)}: unknown field "${key}" in a binding`);
    }

    const token = readSymbol(entry.token, `${field}.token`, at, problems);
    const adapter = readSymbol(entry.adapter, `${field}.adapter`, at, problems);

    if (token && adapter) result.push({ adapter, token });
  }

  return result;
}

function readFrontendHalf(
  half: unknown,
  at: (field: string) => string,
  problems: string[],
): PackageManifestFrontendHalf {
  const base = readHalf(half, 'frontend', at, problems);
  const fields = isRecord(half) ? half : {};

  return {
    ...base,
    bindings: readBindings(fields.bindings, at, problems),
    navigation: readNavigation(fields.navigation, at, problems),
    routes: readStringList(fields.routes, 'frontend.routes', at, problems),
    widgets: readStringList(fields.widgets, 'frontend.widgets', at, problems),
  };
}

/** Bounded contexts whose app folder a package ships: the `apps/<bc>` roots of its frontend copy paths. */
export function shippedFrontendBoundedContexts(manifest: PackageManifest): Set<string> {
  const shipped = new Set<string>();

  for (const path of manifest.frontend.paths) {
    const match = OWNED_FRONTEND_BOUNDED_CONTEXT.exec(path);

    if (match) shipped.add(match[1]);
  }

  return shipped;
}

function validateFrontendBoundedContexts(
  manifest: PackageManifest,
  at: (field: string) => string,
  problems: string[],
): void {
  const { frontend } = manifest;
  const declared: [string, string[]][] = [
    ['frontend.routes', frontend.routes],
    ['frontend.navigation', [...frontend.navigation.projects, ...frontend.navigation.navMain]],
    ['frontend.widgets', frontend.widgets],
  ];

  for (const [field, boundedContexts] of declared) {
    for (const boundedContext of boundedContexts) {
      if (!isShipped(frontend.paths, `${FRONTEND_APPS_ROOT}/${boundedContext}`)) {
        problems.push(
          `${at(field)}: "${boundedContext}" needs ${FRONTEND_APPS_ROOT}/${boundedContext} among the frontend paths`,
        );
      }
    }
  }

  for (const boundedContext of [...frontend.navigation.projects, ...frontend.navigation.navMain]) {
    if (!frontend.routes.includes(boundedContext)) {
      problems.push(`${at('frontend.navigation')}: "${boundedContext}" is not in routes`);
    }
  }
}

function validateFrontendBindings(
  manifest: PackageManifest,
  at: (field: string) => string,
  problems: string[],
): void {
  const shipped = shippedFrontendBoundedContexts(manifest);

  for (const { adapter, token } of manifest.frontend.bindings) {
    if (!token.from.startsWith('@aurora')) {
      problems.push(
        `${at('frontend.bindings')}: token ${token.name} must be imported from @aurora* (HR-PORTS-001), not "${token.from}"`,
      );
    }

    const underOwnedApp = [...shipped].some((boundedContext) =>
      adapter.from.startsWith(`./domains/admin/apps/${boundedContext}/`),
    );

    if (!underOwnedApp) {
      problems.push(
        `${at('frontend.bindings')}: adapter ${adapter.name} must be imported from ./domains/admin/apps/<bc>/ of a bounded context the package ships, not "${adapter.from}"`,
      );
    }
  }
}

function validateUniqueBindings(
  manifests: PackageManifest[],
  fileByName: Map<string, string>,
  problems: string[],
): void {
  const boundBy = new Map<string, string>();

  for (const manifest of manifests) {
    for (const { token } of manifest.frontend.bindings) {
      const first = boundBy.get(token.name);

      if (first) {
        problems.push(
          `${fileByName.get(manifest.name)} frontend.bindings: token ${token.name} is already bound by ${fileByName.get(first)}`,
        );
      } else {
        boundBy.set(token.name, manifest.name);
      }
    }
  }
}

function validateFrontendComposition(
  manifests: PackageManifest[],
  fileByName: Map<string, string>,
  problems: string[],
): void {
  for (const manifest of manifests) {
    const at = (field: string): string => `${fileByName.get(manifest.name)} ${field}`;

    validateFrontendBoundedContexts(manifest, at, problems);
    validateFrontendBindings(manifest, at, problems);
  }

  validateUniqueBindings(manifests, fileByName, problems);
}

/** Bounded contexts a package owns: the `@api/<bc>` and `@app/<bc>` roots of its backend copy paths. */
export function ownedBoundedContexts(manifest: PackageManifest): Set<string> {
  const owned = new Set<string>();

  for (const path of manifest.backend.paths) {
    const match = OWNED_BOUNDED_CONTEXT.exec(path);

    if (match) owned.add(match[1]);
  }

  return owned;
}

/** Schema key of an aggregate: the camel-cased `Pascal(bc) + Pascal(module)` that `catalyst generate` uses. */
export function aggregateSchemaKey(
  boundedContext: string,
  moduleName: string,
): string {
  return toCamelCase(aggregateName(boundedContext, moduleName));
}

export function aggregateName(
  boundedContext: string,
  moduleName: string,
): string {
  return toPascalCase(boundedContext) + toPascalCase(moduleName);
}

function isShipped(paths: string[], file: string): boolean {
  return paths.some((path) => path === file || file.startsWith(`${path}/`));
}

function transitiveRequires(
  name: string,
  byName: Map<string, PackageManifest>,
): Set<string> {
  const closure = new Set<string>();
  const pending = [...(byName.get(name)?.requires ?? [])];

  while (pending.length > 0) {
    const next = pending.pop()!;

    if (closure.has(next)) continue;

    closure.add(next);
    pending.push(...(byName.get(next)?.requires ?? []));
  }

  return closure;
}

function validateBridgeProviders(
  backend: PackageManifestBackendHalf,
  at: (field: string) => string,
  problems: string[],
): void {
  for (const provider of backend.bridges.providers) {
    const file = `src/@bridges/providers/${provider.name}.bridge.ts`;

    if (!isShipped(backend.paths, file)) {
      problems.push(
        `${at('backend.bridges.providers')}: "${provider.name}" needs ${file} among the backend paths`,
      );
    }

    if (provider.adapter && !provider.adapter.from.endsWith(ADAPTERS_BARREL_SUFFIX)) {
      problems.push(
        `${at('backend.bridges.providers')}: adapter.from of "${provider.name}" must end in ${ADAPTERS_BARREL_SUFFIX}`,
      );
    }

    if (provider.token.from.endsWith(ADAPTERS_BARREL_SUFFIX)) {
      problems.push(
        `${at('backend.bridges.providers')}: token.from of "${provider.name}" must not end in ${ADAPTERS_BARREL_SUFFIX} (HR-BARRELS-002)`,
      );
    }
  }
}

function validateBackendComposition(
  manifests: PackageManifest[],
  fileByName: Map<string, string>,
  problems: string[],
): void {
  const byName = new Map(
    manifests.map((manifest) => [manifest.name, manifest]),
  );

  for (const manifest of manifests) {
    const at = (field: string): string =>
      `${fileByName.get(manifest.name)} ${field}`;
    const { backend } = manifest;
    const owned = ownedBoundedContexts(manifest);

    for (const boundedContext of backend.modules) {
      if (!owned.has(boundedContext)) {
        problems.push(
          `${at('backend.modules')}: "${boundedContext}" is not a bounded context the package owns`,
        );
      }
    }

    const declaredKeys = new Set<string>();

    for (const [boundedContext, modules] of Object.entries(backend.aggregates)) {
      if (!owned.has(boundedContext)) {
        problems.push(
          `${at('backend.aggregates')}: "${boundedContext}" is not a bounded context the package owns`,
        );
      }

      for (const { name } of modules)
        declaredKeys.add(aggregateSchemaKey(boundedContext, name));
    }

    for (const ownerKey of Object.keys(backend.relations)) {
      if (!declaredKeys.has(ownerKey)) {
        problems.push(
          `${at('backend.relations')}: "${ownerKey}" is not the schema key of an aggregate the manifest declares`,
        );
      }
    }

    const reachable = new Set(owned);

    for (const required of transitiveRequires(manifest.name, byName)) {
      const requiredManifest = byName.get(required);

      if (!requiredManifest) continue;

      for (const boundedContext of ownedBoundedContexts(requiredManifest))
        reachable.add(boundedContext);
    }

    for (const boundedContext of backend.bridges.imports) {
      if (!reachable.has(boundedContext)) {
        problems.push(
          `${at('backend.bridges.imports')}: "${boundedContext}" is owned neither by the package nor by its requires closure`,
        );
      }
    }

    validateBridgeProviders(backend, at, problems);

    for (const stem of backend.queues) {
      const file = `src/@config/bullmq/${stem}.ts`;

      if (!isShipped(backend.paths, file)) {
        problems.push(
          `${at('backend.queues')}: "${stem}" needs ${file} among the backend paths`,
        );
      }
    }
  }
}

function readManifest(
  source: PackageManifestSource,
  problems: string[],
): PackageManifest | undefined {
  const at = (field: string): string => `${source.file} ${field}`;

  if (!isRecord(source.content)) {
    problems.push(`${source.file}: must be a mapping`);

    return undefined;
  }

  const { content } = source;

  for (const key of Object.keys(content)) {
    if (!MANIFEST_FIELDS.has(key))
      problems.push(`${at(key)}: unknown field`);
  }

  const { label, name } = content;

  if (!isNonEmptyString(name)) {
    problems.push(`${at('name')}: required, a non-empty string`);
  } else if (name !== fileStem(source.file)) {
    problems.push(
      `${at('name')}: "${name}" must equal the file name "${fileStem(source.file)}"`,
    );
  }

  if (!isNonEmptyString(label))
    problems.push(`${at('label')}: required, a non-empty string`);

  const { kind, repository } = content;
  const validKind = PACKAGE_KINDS.find((candidate) => candidate === kind);

  if (!validKind) {
    problems.push(
      `${at('kind')}: required, one of ${PACKAGE_KINDS.join(' | ')}${kind === undefined ? '' : ` (got ${JSON.stringify(kind)})`}`,
    );
  }

  if (validKind === 'framework-solution' && !isNonEmptyString(repository)) {
    problems.push(`${at('repository')}: required for a framework-solution, a non-empty git URL`);
  }

  if (validKind === 'framework' && repository !== undefined) {
    problems.push(`${at('repository')}: only a framework-solution declares a repository`);
  }

  let requires: string[] = [];

  if (content.requires !== undefined) {
    if (
      Array.isArray(content.requires) &&
      content.requires.every((entry) => isNonEmptyString(entry))
    ) {
      requires = content.requires as string[];
    } else {
      problems.push(`${at('requires')}: must be a list of package names`);
    }
  }

  const env: Record<string, null | string> = {};

  if (content.env !== undefined) {
    if (isRecord(content.env)) {
      for (const [key, value] of Object.entries(content.env)) {
        if (typeof value === 'string' || value === null) {
          env[key] = value;
        } else {
          problems.push(`${at(`env.${key}`)}: must be a string, or null for a required key`);
        }
      }
    } else {
      problems.push(`${at('env')}: must be a mapping of key to default value`);
    }
  }

  return {
    backend: readBackendHalf(content.backend, at, problems),
    env,
    frontend: readFrontendHalf(content.frontend, at, problems),
    kind: validKind ?? 'framework',
    label: typeof label === 'string' ? label : '',
    name: typeof name === 'string' ? name : '',
    ...(validKind === 'framework-solution' && isNonEmptyString(repository) ? { repository } : {}),
    requires,
  };
}

function findRequiresCycle(manifests: PackageManifest[]): string[] | undefined {
  const byName = new Map(
    manifests.map((manifest) => [manifest.name, manifest]),
  );
  const done = new Set<string>();

  function visit(name: string, trail: string[]): string[] | undefined {
    const start = trail.indexOf(name);

    if (start !== -1) return [...trail.slice(start), name];

    if (done.has(name)) return undefined;

    const next = [...trail, name];

    for (const required of byName.get(name)?.requires ?? []) {
      if (!byName.has(required)) continue;

      const cycle = visit(required, next);

      if (cycle) return cycle;
    }

    done.add(name);

    return undefined;
  }

  for (const manifest of manifests) {
    const cycle = visit(manifest.name, []);

    if (cycle) return cycle;
  }

  return undefined;
}

/**
 * Validates the whole set (the unit `requires` is resolved against) and returns the typed manifests
 * in input order. Every problem of every manifest is reported in one `PackageManifestError`.
 */
export function parsePackageManifests(
  sources: PackageManifestSource[],
): PackageManifest[] {
  const problems: string[] = [];
  const manifests: PackageManifest[] = [];
  const fileByName = new Map<string, string>();

  for (const source of sources) {
    const manifest = readManifest(source, problems);

    if (manifest) {
      manifests.push(manifest);
      fileByName.set(manifest.name, source.file);
    }
  }

  const known = new Set(manifests.map((manifest) => manifest.name));

  for (const manifest of manifests) {
    for (const required of manifest.requires) {
      if (!known.has(required)) {
        problems.push(
          `${fileByName.get(manifest.name)} requires: unknown package "${required}"`,
        );
      }
    }
  }

  const kindByName = new Map(manifests.map((manifest) => [manifest.name, manifest.kind]));

  for (const manifest of manifests) {
    if (manifest.kind !== 'framework') continue;

    for (const required of manifest.requires) {
      if (kindByName.get(required) === 'framework-solution') {
        problems.push(
          `${fileByName.get(manifest.name)} requires: framework package "${manifest.name}" requires "${required}", a framework-solution (framework never depends on a solution)`,
        );
      }
    }
  }

  const cycle = findRequiresCycle(manifests);

  if (cycle) problems.push(`requires cycle: ${cycle.join(' -> ')}`);

  if (!cycle) {
    validateBackendComposition(manifests, fileByName, problems);
    validateFrontendComposition(manifests, fileByName, problems);
  }

  if (problems.length > 0) throw new PackageManifestError(problems);

  return manifests;
}
