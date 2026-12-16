/**
 * `excludedOperations` — the layer-qualified grammar and its one resolved form.
 *
 * A YAML item is a plain operation name (every layer the operation has) or
 * `{ operation, layers }` (only the listed layers). The loader resolves the
 * whole list once into an operation → layers map; every emission decision reads
 * that map, so no two sites can interpret one entry differently.
 */

import { layerOfPattern, OPERATIONS_PATTERN_PATHS } from '../utils/path-allowed.js';

/**
 * The places an operation can be emitted: the REST controllers and DTOs, the
 * GraphQL resolvers and SDL fields, the `@app` use case, the frontend. `api` is
 * the declared shorthand of `rest` plus `graphql`: it exists in the YAML
 * vocabulary and never in the resolved form.
 */
export const EXCLUDED_LAYER = {
  API: 'api',
  APP: 'app',
  GRAPHQL: 'graphql',
  REST: 'rest',
  UI: 'ui',
} as const;

export type ExcludedLayer = (typeof EXCLUDED_LAYER)[keyof typeof EXCLUDED_LAYER];

/** A layer an operation is actually emitted in: every declared layer except the `api` shorthand. */
export type ResolvedExcludedLayer = Exclude<ExcludedLayer, 'api'>;

/** A layer-qualified `excludedOperations` item, as declared. */
export interface QualifiedExcludedOperation {
  layers: ExcludedLayer[];
  operation: string;
}

/** A validated qualified item whose layers are already expanded (`api` → `rest` + `graphql`). */
interface ResolvedQualifiedEntry {
  layers: ResolvedExcludedLayer[];
  operation: string;
}

/** An `excludedOperations` item as declared in the YAML. */
export type ExcludedOperationEntry = QualifiedExcludedOperation | string;

/**
 * The resolved form: operation → layers it is excluded from, in canonical order,
 * `api` already expanded. An unknown operation named as a plain string is still
 * a key, with no layers.
 */
export type ExcludedOperationLayers = Record<string, ResolvedExcludedLayer[]>;

/** Anything the exclusion readers accept: a loaded schema, a pivot schema or a hand-built one. */
export interface ExcludedOperationsSource {
  boundedContextName?: string;
  excludedOperations?: ExcludedOperationEntry[];
  moduleName?: string;
}

/**
 * Operations the frontend gates. The `ui` layer exists only for these; every
 * other layer comes from the artifact paths of `OPERATIONS_PATTERN_PATHS`.
 */
export const FRONTEND_GATED_OPERATIONS: readonly string[] = [
  'create',
  'createBatch',
  'delete',
  'deleteById',
  'find',
  'findById',
  'get',
  'paginate',
  'update',
  'updateById',
];

/** What each declared layer stands for once resolved: only `api` is a shorthand. */
const LAYER_EXPANSION: Record<ExcludedLayer, readonly ResolvedExcludedLayer[]> = {
  api: [EXCLUDED_LAYER.REST, EXCLUDED_LAYER.GRAPHQL],
  app: [EXCLUDED_LAYER.APP],
  graphql: [EXCLUDED_LAYER.GRAPHQL],
  rest: [EXCLUDED_LAYER.REST],
  ui: [EXCLUDED_LAYER.UI],
};

/** The declared vocabulary, in the order the errors and the docs list it. */
const DECLARED_LAYERS: readonly ExcludedLayer[] = [
  EXCLUDED_LAYER.API,
  EXCLUDED_LAYER.REST,
  EXCLUDED_LAYER.GRAPHQL,
  EXCLUDED_LAYER.APP,
  EXCLUDED_LAYER.UI,
];

/** Canonical order of the resolved layers. */
const LAYER_ORDER: readonly ResolvedExcludedLayer[] = [
  EXCLUDED_LAYER.REST,
  EXCLUDED_LAYER.GRAPHQL,
  EXCLUDED_LAYER.APP,
  EXCLUDED_LAYER.UI,
];

/** Layers an operation has, in canonical order — derived, so it cannot drift from the path table. */
export function getSupportedLayers(operation: string): ResolvedExcludedLayer[] {
  const present = new Set<ResolvedExcludedLayer>();

  if (Object.hasOwn(OPERATIONS_PATTERN_PATHS, operation)) {
    for (const parts of OPERATIONS_PATTERN_PATHS[operation]) {
      present.add(layerOfPattern(parts));
    }
  }

  if (FRONTEND_GATED_OPERATIONS.includes(operation)) {
    present.add(EXCLUDED_LAYER.UI);
  }

  return LAYER_ORDER.filter((layer) => present.has(layer));
}

function isPlainObject(value: unknown): value is Record<string, unknown> {
  return typeof value === 'object' && value !== null && !Array.isArray(value);
}

function entryError(moduleLabel: string, entry: unknown, reason: string): Error {
  return new Error(
    `YAML schema error in "${moduleLabel}": excludedOperations entry ${JSON.stringify(entry)} ${reason}`,
  );
}

function validateQualifiedEntry(
  entry: Record<string, unknown>,
  moduleLabel: string,
): ResolvedQualifiedEntry {
  const { layers, operation } = entry;
  const extraKeys = Object.keys(entry).filter((key) => key !== 'operation' && key !== 'layers');

  if (
    typeof operation !== 'string' ||
    !Array.isArray(layers) ||
    layers.length === 0 ||
    layers.some((layer) => typeof layer !== 'string') ||
    extraKeys.length > 0
  ) {
    const extra = extraKeys.length > 0 ? ` (unexpected key: ${extraKeys.join(', ')})` : '';
    throw entryError(
      moduleLabel,
      entry,
      `is malformed${extra}. A qualified entry has exactly the keys "operation" (a string) and "layers" (a non-empty list of ${DECLARED_LAYERS.join(', ')}).`,
    );
  }

  const unknownLayers = (layers as string[]).filter(
    (layer) => !DECLARED_LAYERS.includes(layer as ExcludedLayer),
  );
  if (unknownLayers.length > 0) {
    throw entryError(
      moduleLabel,
      entry,
      `declares the unknown layer ${unknownLayers.map((layer) => `"${layer}"`).join(', ')}. Valid layers: ${DECLARED_LAYERS.join(', ')}.`,
    );
  }

  const supported = getSupportedLayers(operation);
  if (supported.length === 0) {
    throw entryError(
      moduleLabel,
      entry,
      `qualifies "${operation}", which has no layers: it is not an operation that generates an @api, @app or frontend artifact. List it as a plain string instead.`,
    );
  }

  // Validate what each declared layer resolves to, so `api` is judged as the
  // `rest` + `graphql` it stands for and the error names the layer the operation lacks.
  const unsupported = (layers as ExcludedLayer[]).filter(
    (layer) => !LAYER_EXPANSION[layer].every((resolvedLayer) => supported.includes(resolvedLayer)),
  );
  if (unsupported.length > 0) {
    throw entryError(
      moduleLabel,
      entry,
      `declares the layer ${unsupported.map((layer) => `"${layer}"`).join(', ')}, which "${operation}" does not have. Supported layers for "${operation}": ${supported.join(', ')}.`,
    );
  }

  return {
    layers: (layers as ExcludedLayer[]).flatMap((layer) => LAYER_EXPANSION[layer]),
    operation,
  };
}

/**
 * Resolves a declared `excludedOperations` list into operation → excluded
 * layers. A plain string means every layer the operation has; two entries of
 * one operation combine as the union of their layers. Throws, naming the
 * module and the entry, on a malformed entry or a layer the operation lacks.
 */
export function resolveExcludedOperations(
  declared: unknown,
  moduleLabel: string,
): ExcludedOperationLayers {
  if (!Array.isArray(declared)) return {};

  const collected = new Map<string, Set<ResolvedExcludedLayer>>();

  for (const entry of declared as unknown[]) {
    let operation: string;
    let layers: ResolvedExcludedLayer[];

    if (typeof entry === 'string') {
      operation = entry;
      layers = getSupportedLayers(entry);
    } else if (isPlainObject(entry)) {
      ({ layers, operation } = validateQualifiedEntry(entry, moduleLabel));
    } else {
      throw entryError(
        moduleLabel,
        entry,
        'is neither an operation name nor an { operation, layers } entry.',
      );
    }

    const known = collected.get(operation) ?? new Set<ResolvedExcludedLayer>();
    for (const layer of layers) known.add(layer);
    collected.set(operation, known);
  }

  const resolved: ExcludedOperationLayers = {};
  for (const [operation, layers] of collected) {
    resolved[operation] = LAYER_ORDER.filter((layer) => layers.has(layer));
  }

  return resolved;
}

/** The resolved layers of a schema, always resolved from its declared list. */
export function excludedLayersOf(source: ExcludedOperationsSource): ExcludedOperationLayers {
  return resolveExcludedOperations(
    source.excludedOperations,
    `${source.boundedContextName ?? '?'}/${source.moduleName ?? '?'}`,
  );
}

/** True when the operation is excluded from the given layer; `api` asks for both transports at once. */
export function isExcludedFromLayer(
  layers: ExcludedOperationLayers,
  operation: string,
  layer: ExcludedLayer,
): boolean {
  return (
    Object.hasOwn(layers, operation) &&
    LAYER_EXPANSION[layer].every((resolvedLayer) => layers[operation].includes(resolvedLayer))
  );
}

/** True when the operation is excluded from EVERY layer it has (a plain string, or qualified entries covering them all). */
export function isExcludedFromEveryLayer(layers: ExcludedOperationLayers, operation: string): boolean {
  if (!Object.hasOwn(layers, operation)) return false;

  return getSupportedLayers(operation).every((layer) => layers[operation].includes(layer));
}

/** The part of an `additionalApis` entry the layer readers look at. */
export interface AdditionalApiLayersSource {
  excludedLayers?: unknown;
  path: string;
}

/**
 * Resolves the `excludedLayers` of one `additionalApis` entry through the same
 * vocabulary and `api` expansion as `excludedOperations`. An absent key means
 * no excluded layer; an empty list, a non-list or an unknown layer throws,
 * naming the module and the entry. An additional API has all four layers, so
 * no layer is rejected as one the entry lacks.
 */
export function resolveAdditionalApiExcludedLayers(
  api: AdditionalApiLayersSource,
  moduleLabel: string,
): ResolvedExcludedLayer[] {
  const { excludedLayers } = api;
  if (excludedLayers === undefined) return [];

  const fail = (reason: string): Error =>
    new Error(`YAML schema error in "${moduleLabel}": additionalApis entry "${api.path}" ${reason}`);

  if (!Array.isArray(excludedLayers) || excludedLayers.length === 0) {
    throw fail(
      `declares excludedLayers ${JSON.stringify(excludedLayers)}, which is not a non-empty list of: ${DECLARED_LAYERS.join(', ')}.`,
    );
  }

  const unknownLayers = (excludedLayers as unknown[]).filter(
    (layer) => typeof layer !== 'string' || !DECLARED_LAYERS.includes(layer as ExcludedLayer),
  );
  if (unknownLayers.length > 0) {
    throw fail(
      `declares the unknown excludedLayers value ${unknownLayers.map((layer) => JSON.stringify(layer)).join(', ')}. Valid layers: ${DECLARED_LAYERS.join(', ')}.`,
    );
  }

  const expanded = new Set<ResolvedExcludedLayer>(
    (excludedLayers as ExcludedLayer[]).flatMap((layer) => LAYER_EXPANSION[layer]),
  );

  return LAYER_ORDER.filter((layer) => expanded.has(layer));
}

/**
 * True when the additional API is excluded from the layer; `api` asks for both
 * transports at once. Resolves the declared value again, so a malformed value
 * throws here too; this error carries no module name, only the loader's does.
 */
export function isAdditionalApiExcludedFromLayer(api: AdditionalApiLayersSource, layer: ExcludedLayer): boolean {
  const excluded = resolveAdditionalApiExcludedLayers(api, '?');

  return LAYER_EXPANSION[layer].every((resolvedLayer) => excluded.includes(resolvedLayer));
}

/**
 * The operations each permission action guards: the `@Auth('<bc>.<module>.<action>')` of the
 * controller and resolver templates under `templates/codegen/backend/@api/__module_name__/`
 * (`excluded-operations.test.ts` reads those templates, so this table cannot drift from them).
 * `access` guards no endpoint: it is the frontend navigation permission, always seeded.
 */
export const PERMISSION_OPERATIONS: Readonly<Record<string, readonly string[]>> = {
  create: ['create', 'createBatch'],
  delete: ['delete', 'deleteById'],
  get: ['count', 'find', 'findById', 'get', 'getRaw', 'max', 'min', 'paginate', 'sum'],
  update: ['update', 'updateById'],
  upsert: ['upsert'],
};

/** An additional API as far as permissions go: a mutation is guarded by `update`, a query by `get`. */
type AdditionalApiPermissionSource = AdditionalApiLayersSource & { resolverType: string };

/**
 * Whether the permission `<bc>.<module>.<action>` is worth seeding: some endpoint is guarded by
 * it. False only when every operation the action guards is excluded from the `api` layer (REST
 * and GraphQL both) and no additional API of the module is guarded by it. `access` is always seeded.
 */
export function isPermissionSeeded(
  source: ExcludedOperationsSource & { additionalApis?: AdditionalApiPermissionSource[] },
  action: string,
): boolean {
  if (!Object.hasOwn(PERMISSION_OPERATIONS, action)) return true;

  const layers = excludedLayersOf(source);
  const guardedByOperation = PERMISSION_OPERATIONS[action].some(
    (operation) => !isExcludedFromLayer(layers, operation, 'api'),
  );
  const guardedByAdditionalApi = (source.additionalApis ?? []).some(
    (api) =>
      (api.resolverType === 'query' ? 'get' : 'update') === action &&
      !isAdditionalApiExcludedFromLayer(api, 'api'),
  );

  return guardedByOperation || guardedByAdditionalApi;
}
