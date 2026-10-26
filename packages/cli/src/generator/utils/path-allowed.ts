/** Path exclusion utilities — ports isAllowPath/excludeFiles/excludeOperations from aurora-cli HBS. */

import path from 'node:path';

import type { ExcludedOperationLayers, ResolvedExcludedLayer } from '../domain/excluded-operations.js';

import { toKebabCase } from './string-utils.js';

// prettier-ignore
export const OPERATIONS_PATTERN_PATHS: Record<string, string[][]> = {
    count: [
        ['src', '@api', '__bounded_context_name__', '__module_name__', 'controllers', '__bounded_context_name__-count-__module_name__.controller.spec.ts'],
        ['src', '@api', '__bounded_context_name__', '__module_name__', 'controllers', '__bounded_context_name__-count-__module_name__.controller.ts'],
        ['src', '@api', '__bounded_context_name__', '__module_name__', 'resolvers', '__bounded_context_name__-count-__module_name__.resolver.spec.ts'],
        ['src', '@api', '__bounded_context_name__', '__module_name__', 'resolvers', '__bounded_context_name__-count-__module_name__.resolver.ts'],
        ['src', '@app', '__bounded_context_name__', '__module_name__', 'application', 'count'],
        ['src', '@app', '__bounded_context_name__', '__module_name__', 'application', 'count', '__bounded_context_name__-count-__module_name__.handler.spec.ts'],
        ['src', '@app', '__bounded_context_name__', '__module_name__', 'application', 'count', '__bounded_context_name__-count-__module_name__.handler.ts'],
        ['src', '@app', '__bounded_context_name__', '__module_name__', 'application', 'count', '__bounded_context_name__-count-__module_name__.service.spec.ts'],
        ['src', '@app', '__bounded_context_name__', '__module_name__', 'application', 'count', '__bounded_context_name__-count-__module_name__.service.ts'],
    ],
    create: [
        ['src', '@api', '__bounded_context_name__', '__module_name__', 'dto', '__bounded_context_name__-create-__module_name__.dto.ts'],
        ['src', '@api', '__bounded_context_name__', '__module_name__', 'controllers', '__bounded_context_name__-create-__module_name__.controller.spec.ts'],
        ['src', '@api', '__bounded_context_name__', '__module_name__', 'controllers', '__bounded_context_name__-create-__module_name__.controller.ts'],
        ['src', '@api', '__bounded_context_name__', '__module_name__', 'resolvers', '__bounded_context_name__-create-__module_name__.resolver.spec.ts'],
        ['src', '@api', '__bounded_context_name__', '__module_name__', 'resolvers', '__bounded_context_name__-create-__module_name__.resolver.ts'],
        ['src', '@app', '__bounded_context_name__', '__module_name__', 'application', 'create', '__bounded_context_name__-create-__module_name__.handler.spec.ts'],
        ['src', '@app', '__bounded_context_name__', '__module_name__', 'application', 'create', '__bounded_context_name__-create-__module_name__.handler.ts'],
        ['src', '@app', '__bounded_context_name__', '__module_name__', 'application', 'create', '__bounded_context_name__-create-__module_name__.service.spec.ts'],
        ['src', '@app', '__bounded_context_name__', '__module_name__', 'application', 'create', '__bounded_context_name__-create-__module_name__.service.ts'],
    ],
    createBatch: [
        ['src', '@api', '__bounded_context_name__', '__module_name__', 'controllers', '__bounded_context_name__-create-__module_names__.controller.spec.ts'],
        ['src', '@api', '__bounded_context_name__', '__module_name__', 'controllers', '__bounded_context_name__-create-__module_names__.controller.ts'],
        ['src', '@api', '__bounded_context_name__', '__module_name__', 'resolvers', '__bounded_context_name__-create-__module_names__.resolver.spec.ts'],
        ['src', '@api', '__bounded_context_name__', '__module_name__', 'resolvers', '__bounded_context_name__-create-__module_names__.resolver.ts'],
        ['src', '@app', '__bounded_context_name__', '__module_name__', 'application', 'create', '__bounded_context_name__-create-__module_names__.handler.spec.ts'],
        ['src', '@app', '__bounded_context_name__', '__module_name__', 'application', 'create', '__bounded_context_name__-create-__module_names__.handler.ts'],
        ['src', '@app', '__bounded_context_name__', '__module_name__', 'application', 'create', '__bounded_context_name__-create-__module_names__.service.spec.ts'],
        ['src', '@app', '__bounded_context_name__', '__module_name__', 'application', 'create', '__bounded_context_name__-create-__module_names__.service.ts'],
    ],
    delete: [
        ['src', '@api', '__bounded_context_name__', '__module_name__', 'controllers', '__bounded_context_name__-delete-__module_names__.controller.spec.ts'],
        ['src', '@api', '__bounded_context_name__', '__module_name__', 'controllers', '__bounded_context_name__-delete-__module_names__.controller.ts'],
        ['src', '@api', '__bounded_context_name__', '__module_name__', 'resolvers', '__bounded_context_name__-delete-__module_names__.resolver.spec.ts'],
        ['src', '@api', '__bounded_context_name__', '__module_name__', 'resolvers', '__bounded_context_name__-delete-__module_names__.resolver.ts'],
        ['src', '@app', '__bounded_context_name__', '__module_name__', 'application', 'delete', '__bounded_context_name__-delete-__module_names__.handler.spec.ts'],
        ['src', '@app', '__bounded_context_name__', '__module_name__', 'application', 'delete', '__bounded_context_name__-delete-__module_names__.handler.ts'],
        ['src', '@app', '__bounded_context_name__', '__module_name__', 'application', 'delete', '__bounded_context_name__-delete-__module_names__.service.spec.ts'],
        ['src', '@app', '__bounded_context_name__', '__module_name__', 'application', 'delete', '__bounded_context_name__-delete-__module_names__.service.ts'],
    ],
    deleteById: [
        ['src', '@api', '__bounded_context_name__', '__module_name__', 'controllers', '__bounded_context_name__-delete-__module_name__-by-id.controller.spec.ts'],
        ['src', '@api', '__bounded_context_name__', '__module_name__', 'controllers', '__bounded_context_name__-delete-__module_name__-by-id.controller.ts'],
        ['src', '@api', '__bounded_context_name__', '__module_name__', 'resolvers', '__bounded_context_name__-delete-__module_name__-by-id.resolver.spec.ts'],
        ['src', '@api', '__bounded_context_name__', '__module_name__', 'resolvers', '__bounded_context_name__-delete-__module_name__-by-id.resolver.ts'],
        ['src', '@app', '__bounded_context_name__', '__module_name__', 'application', 'delete', '__bounded_context_name__-delete-__module_name__-by-id.handler.spec.ts'],
        ['src', '@app', '__bounded_context_name__', '__module_name__', 'application', 'delete', '__bounded_context_name__-delete-__module_name__-by-id.handler.ts'],
        ['src', '@app', '__bounded_context_name__', '__module_name__', 'application', 'delete', '__bounded_context_name__-delete-__module_name__-by-id.service.spec.ts'],
        ['src', '@app', '__bounded_context_name__', '__module_name__', 'application', 'delete', '__bounded_context_name__-delete-__module_name__-by-id.service.ts'],
    ],
    find: [
        ['src', '@api', '__bounded_context_name__', '__module_name__', 'controllers', '__bounded_context_name__-find-__module_name__.controller.spec.ts'],
        ['src', '@api', '__bounded_context_name__', '__module_name__', 'controllers', '__bounded_context_name__-find-__module_name__.controller.ts'],
        ['src', '@api', '__bounded_context_name__', '__module_name__', 'resolvers', '__bounded_context_name__-find-__module_name__.resolver.spec.ts'],
        ['src', '@api', '__bounded_context_name__', '__module_name__', 'resolvers', '__bounded_context_name__-find-__module_name__.resolver.ts'],
        ['src', '@app', '__bounded_context_name__', '__module_name__', 'application', 'find', '__bounded_context_name__-find-__module_name__.handler.spec.ts'],
        ['src', '@app', '__bounded_context_name__', '__module_name__', 'application', 'find', '__bounded_context_name__-find-__module_name__.handler.ts'],
        ['src', '@app', '__bounded_context_name__', '__module_name__', 'application', 'find', '__bounded_context_name__-find-__module_name__.service.spec.ts'],
        ['src', '@app', '__bounded_context_name__', '__module_name__', 'application', 'find', '__bounded_context_name__-find-__module_name__.service.ts'],
    ],
    findById: [
        ['src', '@api', '__bounded_context_name__', '__module_name__', 'controllers', '__bounded_context_name__-find-__module_name__-by-id.controller.spec.ts'],
        ['src', '@api', '__bounded_context_name__', '__module_name__', 'controllers', '__bounded_context_name__-find-__module_name__-by-id.controller.ts'],
        ['src', '@api', '__bounded_context_name__', '__module_name__', 'resolvers', '__bounded_context_name__-find-__module_name__-by-id.resolver.spec.ts'],
        ['src', '@api', '__bounded_context_name__', '__module_name__', 'resolvers', '__bounded_context_name__-find-__module_name__-by-id.resolver.ts'],
        ['src', '@app', '__bounded_context_name__', '__module_name__', 'application', 'find', '__bounded_context_name__-find-__module_name__-by-id.handler.spec.ts'],
        ['src', '@app', '__bounded_context_name__', '__module_name__', 'application', 'find', '__bounded_context_name__-find-__module_name__-by-id.handler.ts'],
        ['src', '@app', '__bounded_context_name__', '__module_name__', 'application', 'find', '__bounded_context_name__-find-__module_name__-by-id.service.spec.ts'],
        ['src', '@app', '__bounded_context_name__', '__module_name__', 'application', 'find', '__bounded_context_name__-find-__module_name__-by-id.service.ts'],
    ],
    get: [
        ['src', '@api', '__bounded_context_name__', '__module_name__', 'controllers', '__bounded_context_name__-get-__module_names__.controller.spec.ts'],
        ['src', '@api', '__bounded_context_name__', '__module_name__', 'controllers', '__bounded_context_name__-get-__module_names__.controller.ts'],
        ['src', '@api', '__bounded_context_name__', '__module_name__', 'resolvers', '__bounded_context_name__-get-__module_names__.resolver.spec.ts'],
        ['src', '@api', '__bounded_context_name__', '__module_name__', 'resolvers', '__bounded_context_name__-get-__module_names__.resolver.ts'],
        ['src', '@app', '__bounded_context_name__', '__module_name__', 'application', 'get', '__bounded_context_name__-get-__module_names__.handler.spec.ts'],
        ['src', '@app', '__bounded_context_name__', '__module_name__', 'application', 'get', '__bounded_context_name__-get-__module_names__.handler.ts'],
        ['src', '@app', '__bounded_context_name__', '__module_name__', 'application', 'get', '__bounded_context_name__-get-__module_names__.service.spec.ts'],
        ['src', '@app', '__bounded_context_name__', '__module_name__', 'application', 'get', '__bounded_context_name__-get-__module_names__.service.ts'],
    ],
    getRaw: [
        ['src', '@api', '__bounded_context_name__', '__module_name__', 'controllers', '__bounded_context_name__-get-raw-__module_names__.controller.spec.ts'],
        ['src', '@api', '__bounded_context_name__', '__module_name__', 'controllers', '__bounded_context_name__-get-raw-__module_names__.controller.ts'],
        ['src', '@api', '__bounded_context_name__', '__module_name__', 'resolvers', '__bounded_context_name__-get-raw-__module_names__.resolver.spec.ts'],
        ['src', '@api', '__bounded_context_name__', '__module_name__', 'resolvers', '__bounded_context_name__-get-raw-__module_names__.resolver.ts'],
        ['src', '@app', '__bounded_context_name__', '__module_name__', 'application', 'get', '__bounded_context_name__-get-raw-__module_names__.handler.spec.ts'],
        ['src', '@app', '__bounded_context_name__', '__module_name__', 'application', 'get', '__bounded_context_name__-get-raw-__module_names__.handler.ts'],
        ['src', '@app', '__bounded_context_name__', '__module_name__', 'application', 'get', '__bounded_context_name__-get-raw-__module_names__.service.spec.ts'],
        ['src', '@app', '__bounded_context_name__', '__module_name__', 'application', 'get', '__bounded_context_name__-get-raw-__module_names__.service.ts'],
    ],
    max: [
        ['src', '@api', '__bounded_context_name__', '__module_name__', 'controllers', '__bounded_context_name__-max-__module_name__.controller.spec.ts'],
        ['src', '@api', '__bounded_context_name__', '__module_name__', 'controllers', '__bounded_context_name__-max-__module_name__.controller.ts'],
        ['src', '@api', '__bounded_context_name__', '__module_name__', 'resolvers', '__bounded_context_name__-max-__module_name__.resolver.spec.ts'],
        ['src', '@api', '__bounded_context_name__', '__module_name__', 'resolvers', '__bounded_context_name__-max-__module_name__.resolver.ts'],
        ['src', '@app', '__bounded_context_name__', '__module_name__', 'application', 'max'],
        ['src', '@app', '__bounded_context_name__', '__module_name__', 'application', 'max', '__bounded_context_name__-max-__module_name__.handler.spec.ts'],
        ['src', '@app', '__bounded_context_name__', '__module_name__', 'application', 'max', '__bounded_context_name__-max-__module_name__.handler.ts'],
        ['src', '@app', '__bounded_context_name__', '__module_name__', 'application', 'max', '__bounded_context_name__-max-__module_name__.service.spec.ts'],
        ['src', '@app', '__bounded_context_name__', '__module_name__', 'application', 'max', '__bounded_context_name__-max-__module_name__.service.ts'],
    ],
    min: [
        ['src', '@api', '__bounded_context_name__', '__module_name__', 'controllers', '__bounded_context_name__-min-__module_name__.controller.spec.ts'],
        ['src', '@api', '__bounded_context_name__', '__module_name__', 'controllers', '__bounded_context_name__-min-__module_name__.controller.ts'],
        ['src', '@api', '__bounded_context_name__', '__module_name__', 'resolvers', '__bounded_context_name__-min-__module_name__.resolver.spec.ts'],
        ['src', '@api', '__bounded_context_name__', '__module_name__', 'resolvers', '__bounded_context_name__-min-__module_name__.resolver.ts'],
        ['src', '@app', '__bounded_context_name__', '__module_name__', 'application', 'min'],
        ['src', '@app', '__bounded_context_name__', '__module_name__', 'application', 'min', '__bounded_context_name__-min-__module_name__.handler.spec.ts'],
        ['src', '@app', '__bounded_context_name__', '__module_name__', 'application', 'min', '__bounded_context_name__-min-__module_name__.handler.ts'],
        ['src', '@app', '__bounded_context_name__', '__module_name__', 'application', 'min', '__bounded_context_name__-min-__module_name__.service.spec.ts'],
        ['src', '@app', '__bounded_context_name__', '__module_name__', 'application', 'min', '__bounded_context_name__-min-__module_name__.service.ts'],
    ],
    paginate: [
        ['src', '@api', '__bounded_context_name__', '__module_name__', 'controllers', '__bounded_context_name__-paginate-__module_names__.controller.spec.ts'],
        ['src', '@api', '__bounded_context_name__', '__module_name__', 'controllers', '__bounded_context_name__-paginate-__module_names__.controller.ts'],
        ['src', '@api', '__bounded_context_name__', '__module_name__', 'resolvers', '__bounded_context_name__-paginate-__module_names__.resolver.spec.ts'],
        ['src', '@api', '__bounded_context_name__', '__module_name__', 'resolvers', '__bounded_context_name__-paginate-__module_names__.resolver.ts'],
        ['src', '@app', '__bounded_context_name__', '__module_name__', 'application', 'paginate', '__bounded_context_name__-paginate-__module_names__.handler.spec.ts'],
        ['src', '@app', '__bounded_context_name__', '__module_name__', 'application', 'paginate', '__bounded_context_name__-paginate-__module_names__.handler.ts'],
        ['src', '@app', '__bounded_context_name__', '__module_name__', 'application', 'paginate', '__bounded_context_name__-paginate-__module_names__.service.spec.ts'],
        ['src', '@app', '__bounded_context_name__', '__module_name__', 'application', 'paginate', '__bounded_context_name__-paginate-__module_names__.service.ts'],
    ],
    sum: [
        ['src', '@api', '__bounded_context_name__', '__module_name__', 'controllers', '__bounded_context_name__-sum-__module_name__.controller.spec.ts'],
        ['src', '@api', '__bounded_context_name__', '__module_name__', 'controllers', '__bounded_context_name__-sum-__module_name__.controller.ts'],
        ['src', '@api', '__bounded_context_name__', '__module_name__', 'resolvers', '__bounded_context_name__-sum-__module_name__.resolver.spec.ts'],
        ['src', '@api', '__bounded_context_name__', '__module_name__', 'resolvers', '__bounded_context_name__-sum-__module_name__.resolver.ts'],
        ['src', '@app', '__bounded_context_name__', '__module_name__', 'application', 'sum'],
        ['src', '@app', '__bounded_context_name__', '__module_name__', 'application', 'sum', '__bounded_context_name__-sum-__module_name__.handler.spec.ts'],
        ['src', '@app', '__bounded_context_name__', '__module_name__', 'application', 'sum', '__bounded_context_name__-sum-__module_name__.handler.ts'],
        ['src', '@app', '__bounded_context_name__', '__module_name__', 'application', 'sum', '__bounded_context_name__-sum-__module_name__.service.spec.ts'],
        ['src', '@app', '__bounded_context_name__', '__module_name__', 'application', 'sum', '__bounded_context_name__-sum-__module_name__.service.ts'],
    ],
    update: [
        ['src', '@api', '__bounded_context_name__', '__module_name__', 'controllers', '__bounded_context_name__-update-__module_names__.controller.spec.ts'],
        ['src', '@api', '__bounded_context_name__', '__module_name__', 'controllers', '__bounded_context_name__-update-__module_names__.controller.ts'],
        ['src', '@api', '__bounded_context_name__', '__module_name__', 'resolvers', '__bounded_context_name__-update-__module_names__.resolver.spec.ts'],
        ['src', '@api', '__bounded_context_name__', '__module_name__', 'resolvers', '__bounded_context_name__-update-__module_names__.resolver.ts'],
        ['src', '@app', '__bounded_context_name__', '__module_name__', 'application', 'update', '__bounded_context_name__-update-__module_names__.handler.spec.ts'],
        ['src', '@app', '__bounded_context_name__', '__module_name__', 'application', 'update', '__bounded_context_name__-update-__module_names__.handler.ts'],
        ['src', '@app', '__bounded_context_name__', '__module_name__', 'application', 'update', '__bounded_context_name__-update-__module_names__.service.spec.ts'],
        ['src', '@app', '__bounded_context_name__', '__module_name__', 'application', 'update', '__bounded_context_name__-update-__module_names__.service.ts'],
    ],
    updateAndIncrement: [
        ['src', '@app', '__bounded_context_name__', '__module_name__', 'application', 'update', '__bounded_context_name__-update-and-increment-__module_names__.handler.spec.ts'],
        ['src', '@app', '__bounded_context_name__', '__module_name__', 'application', 'update', '__bounded_context_name__-update-and-increment-__module_names__.handler.ts'],
        ['src', '@app', '__bounded_context_name__', '__module_name__', 'application', 'update', '__bounded_context_name__-update-and-increment-__module_names__.service.spec.ts'],
        ['src', '@app', '__bounded_context_name__', '__module_name__', 'application', 'update', '__bounded_context_name__-update-and-increment-__module_names__.service.ts'],
    ],
    updateById: [
        ['src', '@api', '__bounded_context_name__', '__module_name__', 'controllers', '__bounded_context_name__-update-__module_name__-by-id.controller.spec.ts'],
        ['src', '@api', '__bounded_context_name__', '__module_name__', 'controllers', '__bounded_context_name__-update-__module_name__-by-id.controller.ts'],
        ['src', '@api', '__bounded_context_name__', '__module_name__', 'resolvers', '__bounded_context_name__-update-__module_name__-by-id.resolver.spec.ts'],
        ['src', '@api', '__bounded_context_name__', '__module_name__', 'resolvers', '__bounded_context_name__-update-__module_name__-by-id.resolver.ts'],
        ['src', '@app', '__bounded_context_name__', '__module_name__', 'application', 'update', '__bounded_context_name__-update-__module_name__-by-id.handler.spec.ts'],
        ['src', '@app', '__bounded_context_name__', '__module_name__', 'application', 'update', '__bounded_context_name__-update-__module_name__-by-id.handler.ts'],
        ['src', '@app', '__bounded_context_name__', '__module_name__', 'application', 'update', '__bounded_context_name__-update-__module_name__-by-id.service.spec.ts'],
        ['src', '@app', '__bounded_context_name__', '__module_name__', 'application', 'update', '__bounded_context_name__-update-__module_name__-by-id.service.ts'],
    ],
    upsert: [
        ['src', '@api', '__bounded_context_name__', '__module_name__', 'controllers', '__bounded_context_name__-upsert-__module_name__.controller.spec.ts'],
        ['src', '@api', '__bounded_context_name__', '__module_name__', 'controllers', '__bounded_context_name__-upsert-__module_name__.controller.ts'],
        ['src', '@api', '__bounded_context_name__', '__module_name__', 'resolvers', '__bounded_context_name__-upsert-__module_name__.resolver.spec.ts'],
        ['src', '@api', '__bounded_context_name__', '__module_name__', 'resolvers', '__bounded_context_name__-upsert-__module_name__.resolver.ts'],
        ['src', '@app', '__bounded_context_name__', '__module_name__', 'application', 'upsert'],
        ['src', '@app', '__bounded_context_name__', '__module_name__', 'application', 'upsert', '__bounded_context_name__-upsert-__module_name__.handler.spec.ts'],
        ['src', '@app', '__bounded_context_name__', '__module_name__', 'application', 'upsert', '__bounded_context_name__-upsert-__module_name__.handler.ts'],
        ['src', '@app', '__bounded_context_name__', '__module_name__', 'application', 'upsert', '__bounded_context_name__-upsert-__module_name__.service.spec.ts'],
        ['src', '@app', '__bounded_context_name__', '__module_name__', 'application', 'upsert', '__bounded_context_name__-upsert-__module_name__.service.ts'],
    ],
};

/**
 * The layer of a path, from its container and folder segments (`@app/...` is
 * `app`; `@api/<bc>/<module>/controllers|dto` is `rest`, `.../resolvers` is
 * `graphql`). The one folder → layer rule: the operation path table and the
 * additional-API write gate both read it. A path outside those folders has none.
 */
export function layerOfPathSegments(segments: string[]): ResolvedExcludedLayer | undefined {
  if (segments.includes('@app')) return 'app';

  const apiIndex = segments.indexOf('@api');
  if (apiIndex === -1) return undefined;

  const folder = segments[apiIndex + 3];
  if (folder === 'controllers' || folder === 'dto') return 'rest';
  if (folder === 'resolvers') return 'graphql';

  return undefined;
}

/** The layer a pattern path of `OPERATIONS_PATTERN_PATHS` belongs to; every entry must have one. */
export function layerOfPattern(parts: string[]): ResolvedExcludedLayer {
  const layer = layerOfPathSegments(parts);
  if (layer) return layer;

  throw new Error(`OPERATIONS_PATTERN_PATHS entry "${parts.join('/')}" has no layer: its @api folder must be controllers, dto or resolvers.`);
}

/**
 * The artifact paths of `operation` that an exclusion of `layers` removes: a
 * path is suppressed only when its OWN layer is excluded. An operation with no
 * pattern entry (plain `updateById`, `find`) has none.
 */
function patternsOfExcludedLayers(operation: string, layers: ResolvedExcludedLayer[]): string[][] {
  if (!Object.hasOwn(OPERATIONS_PATTERN_PATHS, operation)) return [];

  return OPERATIONS_PATTERN_PATHS[operation].filter((parts) => layers.includes(layerOfPattern(parts)));
}

function resolvePatternPaths(
  patterns: string[][],
  boundedContextName: string,
  moduleName: string,
  moduleNames: string,
): Set<string> {
  const resolved = new Set<string>();
  for (const parts of patterns) {
    resolved.add(
      path.join(
        ...parts.map((part) =>
          part
            .replaceAll(
              '__bounded_context_name__',
              toKebabCase(boundedContextName),
            )
            .replaceAll('__module_name__', toKebabCase(moduleName))
            .replaceAll('__module_names__', toKebabCase(moduleNames)),
        ),
      ),
    );
  }

  return resolved;
}

/**
 * Check if a path is allowed against `excludedFiles` and `excludedOperations`.
 * Low-level implementation used by the property-filters wrapper.
 */
export function isPathAllowedByExclusions(
  excludedFiles: string[] | undefined,
  excludedOperations: ExcludedOperationLayers | undefined,
  boundedContextName: string,
  moduleName: string,
  moduleNames: string,
  operation: string,
  ...pathSegments: string[]
): boolean {
  // Normalize to POSIX separators for consistent comparison — pathSegments are
  // platform-joined (path.join), but excludedFiles is authored in aurora.yaml
  // with forward slashes. Without this, exclusions silently no-op on Windows.
  const filePath = path.join(...pathSegments).split(path.sep).join('/');

  if (
    Array.isArray(excludedFiles) &&
    excludedFiles.length > 0 &&
    excludedFiles.includes(filePath)
  )
    return false;

  if (excludedOperations && Object.hasOwn(excludedOperations, operation)) {
    const patterns = patternsOfExcludedLayers(operation, excludedOperations[operation]);
    const resolved = resolvePatternPaths(
      patterns,
      boundedContextName,
      moduleName,
      moduleNames,
    );
    const normalizedResolved = new Set(
      [...resolved].map((p) => p.split(path.sep).join('/')),
    );
    if (normalizedResolved.has(filePath)) {
      return false;
    }
  }

  return true;
}

/** Filter target paths against excluded files/operations. Used by file-manager.ts. */
export function isFilePathAllowed(
  targetPath: string,
  excludedFiles: string[],
  excludedOperations: ExcludedOperationLayers,
  boundedContextName: string,
  moduleName: string,
  moduleNames: string,
): boolean {
  // Normalize to POSIX separators for consistent comparison
  const normalizedPath = targetPath.split(path.sep).join('/');

  if (excludedFiles.length > 0) {
    for (const excluded of excludedFiles) {
      if (normalizedPath === excluded || normalizedPath.endsWith(excluded)) {
        return false;
      }

      // Glob-style suffix: `src/@app/**`
      if (excluded.endsWith('/**')) {
        const prefix = excluded.slice(0, -3);
        if (normalizedPath.startsWith(prefix)) {
          return false;
        }
      }
    }
  }

  for (const [operation, layers] of Object.entries(excludedOperations)) {
    const resolved = resolvePatternPaths(
      patternsOfExcludedLayers(operation, layers),
      boundedContextName,
      moduleName,
      moduleNames,
    );

    for (const resolvedPath of resolved) {
      const normalizedResolved = resolvedPath.split(path.sep).join('/');
      if (
        normalizedPath === normalizedResolved ||
        normalizedPath.endsWith(normalizedResolved)
      ) {
        return false;
      }
    }
  }

  return true;
}
