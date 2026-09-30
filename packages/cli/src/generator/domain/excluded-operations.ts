/**
 * `excludedOperations` — the layer-qualified grammar and its one resolved form.
 *
 * A YAML item is a plain operation name (every layer the operation has) or
 * `{ operation, layers }` (only the listed layers). The loader resolves the
 * whole list once into an operation → layers map; every emission decision reads
 * that map, so no two sites can interpret one entry differently.
 */

import { layerOfPattern, OPERATIONS_PATTERN_PATHS } from '../utils/path-allowed.js';

/** The three places an operation can be emitted: the `@api` surface, the `@app` use case, the frontend. */
export const EXCLUDED_LAYER = {
  API: 'api',
  APP: 'app',
  UI: 'ui',
} as const;

export type ExcludedLayer = (typeof EXCLUDED_LAYER)[keyof typeof EXCLUDED_LAYER];

/** A layer-qualified `excludedOperations` item. */
export interface QualifiedExcludedOperation {
  layers: ExcludedLayer[];
  operation: string;
}

/** An `excludedOperations` item as declared in the YAML. */
export type ExcludedOperationEntry = QualifiedExcludedOperation | string;

/**
 * The resolved form: operation → layers it is excluded from, in canonical order.
 * An operation with no generated layer (`find`) is still a key, with no layers.
 */
export type ExcludedOperationLayers = Record<string, ExcludedLayer[]>;

/** Anything the exclusion readers accept: a loaded schema, a pivot schema or a hand-built one. */
export interface ExcludedOperationsSource {
  boundedContextName?: string;
  excludedOperationLayers?: ExcludedOperationLayers;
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
  'update',
  'updateById',
];

const LAYER_ORDER: readonly ExcludedLayer[] = [EXCLUDED_LAYER.API, EXCLUDED_LAYER.APP, EXCLUDED_LAYER.UI];

/** Layers an operation has, in canonical order — derived, so it cannot drift from the path table. */
export function getSupportedLayers(operation: string): ExcludedLayer[] {
  const present = new Set<ExcludedLayer>();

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
): QualifiedExcludedOperation {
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
      `is malformed${extra}. A qualified entry has exactly the keys "operation" (a string) and "layers" (a non-empty list of ${LAYER_ORDER.join(', ')}).`,
    );
  }

  const unknownLayers = (layers as string[]).filter(
    (layer) => !LAYER_ORDER.includes(layer as ExcludedLayer),
  );
  if (unknownLayers.length > 0) {
    throw entryError(
      moduleLabel,
      entry,
      `declares the unknown layer ${unknownLayers.map((layer) => `"${layer}"`).join(', ')}. Valid layers: ${LAYER_ORDER.join(', ')}.`,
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

  const unsupported = (layers as ExcludedLayer[]).filter((layer) => !supported.includes(layer));
  if (unsupported.length > 0) {
    throw entryError(
      moduleLabel,
      entry,
      `declares the layer ${unsupported.map((layer) => `"${layer}"`).join(', ')}, which "${operation}" does not have. Supported layers for "${operation}": ${supported.join(', ')}.`,
    );
  }

  return { layers: layers as ExcludedLayer[], operation };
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

  const collected = new Map<string, Set<ExcludedLayer>>();

  for (const entry of declared as unknown[]) {
    let operation: string;
    let layers: ExcludedLayer[];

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

    const known = collected.get(operation) ?? new Set<ExcludedLayer>();
    for (const layer of layers) known.add(layer);
    collected.set(operation, known);
  }

  const resolved: ExcludedOperationLayers = {};
  for (const [operation, layers] of collected) {
    resolved[operation] = LAYER_ORDER.filter((layer) => layers.has(layer));
  }

  return resolved;
}

/** The resolved layers of a schema: the loader's, or — for a schema built without it — the same resolution of its declared list. */
export function excludedLayersOf(source: ExcludedOperationsSource): ExcludedOperationLayers {
  return (
    source.excludedOperationLayers ??
    resolveExcludedOperations(
      source.excludedOperations,
      `${source.boundedContextName ?? '?'}/${source.moduleName ?? '?'}`,
    )
  );
}

/** True when the operation is excluded from the given layer. */
export function isExcludedFromLayer(
  layers: ExcludedOperationLayers,
  operation: string,
  layer: ExcludedLayer,
): boolean {
  return Object.hasOwn(layers, operation) && layers[operation].includes(layer);
}

/** True when the operation is excluded from EVERY layer it has (a plain string, or qualified entries covering them all). */
export function isExcludedFromEveryLayer(layers: ExcludedOperationLayers, operation: string): boolean {
  if (!Object.hasOwn(layers, operation)) return false;

  return getSupportedLayers(operation).every((layer) => layers[operation].includes(layer));
}
