/**
 * Path exclusion utilities.
 * Ports isAllowPath, notInArray, excludeFiles, and excludeOperations
 * from the original aurora-cli Handlebars helpers.
 */

import path from 'node:path';

import { toKebabCase } from './string-utils.js';

// prettier-ignore
const OPERATIONS_PATTERN_PATHS: Record<string, string[][]> = {
    count: [
        ['src', '@app', '__bounded_context_name__', '__module_name__', 'application', 'count'],
        ['src', '@app', '__bounded_context_name__', '__module_name__', 'application', 'count', '__bounded_context_name__-count-__module_name__.query-handler.spec.ts'],
        ['src', '@app', '__bounded_context_name__', '__module_name__', 'application', 'count', '__bounded_context_name__-count-__module_name__.query-handler.ts'],
        ['src', '@app', '__bounded_context_name__', '__module_name__', 'application', 'count', '__bounded_context_name__-count-__module_name__.query.ts'],
        ['src', '@app', '__bounded_context_name__', '__module_name__', 'application', 'count', '__bounded_context_name__-count-__module_name__.service.spec.ts'],
        ['src', '@app', '__bounded_context_name__', '__module_name__', 'application', 'count', '__bounded_context_name__-count-__module_name__.service.ts'],
    ],
    create: [
        ['src', '@api', '__bounded_context_name__', '__module_name__', 'controllers', '__bounded_context_name__-create-__module_name__.controller.spec.ts'],
        ['src', '@api', '__bounded_context_name__', '__module_name__', 'controllers', '__bounded_context_name__-create-__module_name__.controller.ts'],
        ['src', '@api', '__bounded_context_name__', '__module_name__', 'handlers', '__bounded_context_name__-create-__module_name__.handler.spec.ts'],
        ['src', '@api', '__bounded_context_name__', '__module_name__', 'handlers', '__bounded_context_name__-create-__module_name__.handler.ts'],
        ['src', '@api', '__bounded_context_name__', '__module_name__', 'resolvers', '__bounded_context_name__-create-__module_name__.resolver.spec.ts'],
        ['src', '@api', '__bounded_context_name__', '__module_name__', 'resolvers', '__bounded_context_name__-create-__module_name__.resolver.ts'],
        ['src', '@app', '__bounded_context_name__', '__module_name__', 'application', 'create', '__bounded_context_name__-create-__module_name__.command-handler.spec.ts'],
        ['src', '@app', '__bounded_context_name__', '__module_name__', 'application', 'create', '__bounded_context_name__-create-__module_name__.command-handler.ts'],
        ['src', '@app', '__bounded_context_name__', '__module_name__', 'application', 'create', '__bounded_context_name__-create-__module_name__.command.ts'],
        ['src', '@app', '__bounded_context_name__', '__module_name__', 'application', 'create', '__bounded_context_name__-create-__module_name__.service.spec.ts'],
        ['src', '@app', '__bounded_context_name__', '__module_name__', 'application', 'create', '__bounded_context_name__-create-__module_name__.service.ts'],
    ],
    createBatch: [
        ['src', '@api', '__bounded_context_name__', '__module_name__', 'controllers', '__bounded_context_name__-create-__module_names__.controller.spec.ts'],
        ['src', '@api', '__bounded_context_name__', '__module_name__', 'controllers', '__bounded_context_name__-create-__module_names__.controller.ts'],
        ['src', '@api', '__bounded_context_name__', '__module_name__', 'handlers', '__bounded_context_name__-create-__module_names__.handler.spec.ts'],
        ['src', '@api', '__bounded_context_name__', '__module_name__', 'handlers', '__bounded_context_name__-create-__module_names__.handler.ts'],
        ['src', '@api', '__bounded_context_name__', '__module_name__', 'resolvers', '__bounded_context_name__-create-__module_names__.resolver.spec.ts'],
        ['src', '@api', '__bounded_context_name__', '__module_name__', 'resolvers', '__bounded_context_name__-create-__module_names__.resolver.ts'],
        ['src', '@app', '__bounded_context_name__', '__module_name__', 'application', 'create', '__bounded_context_name__-create-__module_names__.command-handler.spec.ts'],
        ['src', '@app', '__bounded_context_name__', '__module_name__', 'application', 'create', '__bounded_context_name__-create-__module_names__.command-handler.ts'],
        ['src', '@app', '__bounded_context_name__', '__module_name__', 'application', 'create', '__bounded_context_name__-create-__module_names__.command.ts'],
        ['src', '@app', '__bounded_context_name__', '__module_name__', 'application', 'create', '__bounded_context_name__-create-__module_names__.service.spec.ts'],
        ['src', '@app', '__bounded_context_name__', '__module_name__', 'application', 'create', '__bounded_context_name__-create-__module_names__.service.ts'],
    ],
    delete: [
        ['src', '@api', '__bounded_context_name__', '__module_name__', 'controllers', '__bounded_context_name__-delete-__module_names__.controller.spec.ts'],
        ['src', '@api', '__bounded_context_name__', '__module_name__', 'controllers', '__bounded_context_name__-delete-__module_names__.controller.ts'],
        ['src', '@api', '__bounded_context_name__', '__module_name__', 'handlers', '__bounded_context_name__-delete-__module_names__.handler.spec.ts'],
        ['src', '@api', '__bounded_context_name__', '__module_name__', 'handlers', '__bounded_context_name__-delete-__module_names__.handler.ts'],
        ['src', '@api', '__bounded_context_name__', '__module_name__', 'resolvers', '__bounded_context_name__-delete-__module_names__.resolver.spec.ts'],
        ['src', '@api', '__bounded_context_name__', '__module_name__', 'resolvers', '__bounded_context_name__-delete-__module_names__.resolver.ts'],
        ['src', '@app', '__bounded_context_name__', '__module_name__', 'application', 'delete', '__bounded_context_name__-delete-__module_names__.command-handler.spec.ts'],
        ['src', '@app', '__bounded_context_name__', '__module_name__', 'application', 'delete', '__bounded_context_name__-delete-__module_names__.command-handler.ts'],
        ['src', '@app', '__bounded_context_name__', '__module_name__', 'application', 'delete', '__bounded_context_name__-delete-__module_names__.command.ts'],
        ['src', '@app', '__bounded_context_name__', '__module_name__', 'application', 'delete', '__bounded_context_name__-delete-__module_names__.service.spec.ts'],
        ['src', '@app', '__bounded_context_name__', '__module_name__', 'application', 'delete', '__bounded_context_name__-delete-__module_names__.service.ts'],
        ['src', '@app', '__bounded_context_name__', '__module_name__', 'application', 'events', '__bounded_context_name__-deleted-__module_names__.event-handler.ts'],
        ['src', '@app', '__bounded_context_name__', '__module_name__', 'application', 'events', '__bounded_context_name__-deleted-__module_names__.event.ts'],
    ],
    getRaw: [
        ['src', '@api', '__bounded_context_name__', '__module_name__', 'controllers', '__bounded_context_name__-get-raw-__module_names__.controller.spec.ts'],
        ['src', '@api', '__bounded_context_name__', '__module_name__', 'controllers', '__bounded_context_name__-get-raw-__module_names__.controller.ts'],
        ['src', '@api', '__bounded_context_name__', '__module_name__', 'handlers', '__bounded_context_name__-get-raw-__module_names__.handler.spec.ts'],
        ['src', '@api', '__bounded_context_name__', '__module_name__', 'handlers', '__bounded_context_name__-get-raw-__module_names__.handler.ts'],
        ['src', '@api', '__bounded_context_name__', '__module_name__', 'resolvers', '__bounded_context_name__-get-raw-__module_names__.resolver.spec.ts'],
        ['src', '@api', '__bounded_context_name__', '__module_name__', 'resolvers', '__bounded_context_name__-get-raw-__module_names__.resolver.ts'],
        ['src', '@app', '__bounded_context_name__', '__module_name__', 'application', 'get', '__bounded_context_name__-get-raw-__module_names__.query-handler.spec.ts'],
        ['src', '@app', '__bounded_context_name__', '__module_name__', 'application', 'get', '__bounded_context_name__-get-raw-__module_names__.query-handler.ts'],
        ['src', '@app', '__bounded_context_name__', '__module_name__', 'application', 'get', '__bounded_context_name__-get-raw-__module_names__.query.ts'],
        ['src', '@app', '__bounded_context_name__', '__module_name__', 'application', 'get', '__bounded_context_name__-get-raw-__module_names__.service.spec.ts'],
        ['src', '@app', '__bounded_context_name__', '__module_name__', 'application', 'get', '__bounded_context_name__-get-raw-__module_names__.service.ts'],
    ],
    max: [
        ['src', '@app', '__bounded_context_name__', '__module_name__', 'application', 'max'],
        ['src', '@app', '__bounded_context_name__', '__module_name__', 'application', 'max', '__bounded_context_name__-max-__module_name__.query-handler.spec.ts'],
        ['src', '@app', '__bounded_context_name__', '__module_name__', 'application', 'max', '__bounded_context_name__-max-__module_name__.query-handler.ts'],
        ['src', '@app', '__bounded_context_name__', '__module_name__', 'application', 'max', '__bounded_context_name__-max-__module_name__.query.ts'],
        ['src', '@app', '__bounded_context_name__', '__module_name__', 'application', 'max', '__bounded_context_name__-max-__module_name__.service.spec.ts'],
        ['src', '@app', '__bounded_context_name__', '__module_name__', 'application', 'max', '__bounded_context_name__-max-__module_name__.service.ts'],
    ],
    min: [
        ['src', '@app', '__bounded_context_name__', '__module_name__', 'application', 'min'],
        ['src', '@app', '__bounded_context_name__', '__module_name__', 'application', 'min', '__bounded_context_name__-min-__module_name__.query-handler.spec.ts'],
        ['src', '@app', '__bounded_context_name__', '__module_name__', 'application', 'min', '__bounded_context_name__-min-__module_name__.query-handler.ts'],
        ['src', '@app', '__bounded_context_name__', '__module_name__', 'application', 'min', '__bounded_context_name__-min-__module_name__.query.ts'],
        ['src', '@app', '__bounded_context_name__', '__module_name__', 'application', 'min', '__bounded_context_name__-min-__module_name__.service.spec.ts'],
        ['src', '@app', '__bounded_context_name__', '__module_name__', 'application', 'min', '__bounded_context_name__-min-__module_name__.service.ts'],
    ],
    sum: [
        ['src', '@app', '__bounded_context_name__', '__module_name__', 'application', 'sum'],
        ['src', '@app', '__bounded_context_name__', '__module_name__', 'application', 'sum', '__bounded_context_name__-sum-__module_name__.query-handler.spec.ts'],
        ['src', '@app', '__bounded_context_name__', '__module_name__', 'application', 'sum', '__bounded_context_name__-sum-__module_name__.query-handler.ts'],
        ['src', '@app', '__bounded_context_name__', '__module_name__', 'application', 'sum', '__bounded_context_name__-sum-__module_name__.query.ts'],
        ['src', '@app', '__bounded_context_name__', '__module_name__', 'application', 'sum', '__bounded_context_name__-sum-__module_name__.service.spec.ts'],
        ['src', '@app', '__bounded_context_name__', '__module_name__', 'application', 'sum', '__bounded_context_name__-sum-__module_name__.service.ts'],
    ],
    update: [
        ['src', '@api', '__bounded_context_name__', '__module_name__', 'controllers', '__bounded_context_name__-update-__module_names__.controller.spec.ts'],
        ['src', '@api', '__bounded_context_name__', '__module_name__', 'controllers', '__bounded_context_name__-update-__module_names__.controller.ts'],
        ['src', '@api', '__bounded_context_name__', '__module_name__', 'handlers', '__bounded_context_name__-update-__module_names__.handler.spec.ts'],
        ['src', '@api', '__bounded_context_name__', '__module_name__', 'handlers', '__bounded_context_name__-update-__module_names__.handler.ts'],
        ['src', '@api', '__bounded_context_name__', '__module_name__', 'resolvers', '__bounded_context_name__-update-__module_names__.resolver.spec.ts'],
        ['src', '@api', '__bounded_context_name__', '__module_name__', 'resolvers', '__bounded_context_name__-update-__module_names__.resolver.ts'],
        ['src', '@app', '__bounded_context_name__', '__module_name__', 'application', 'update', '__bounded_context_name__-update-__module_names__.command-handler.spec.ts'],
        ['src', '@app', '__bounded_context_name__', '__module_name__', 'application', 'update', '__bounded_context_name__-update-__module_names__.command-handler.ts'],
        ['src', '@app', '__bounded_context_name__', '__module_name__', 'application', 'update', '__bounded_context_name__-update-__module_names__.command.ts'],
        ['src', '@app', '__bounded_context_name__', '__module_name__', 'application', 'update', '__bounded_context_name__-update-__module_names__.service.spec.ts'],
        ['src', '@app', '__bounded_context_name__', '__module_name__', 'application', 'update', '__bounded_context_name__-update-__module_names__.service.ts'],
        ['src', '@app', '__bounded_context_name__', '__module_name__', 'application', 'events', '__bounded_context_name__-updated-__module_names__.event-handler.ts'],
        ['src', '@app', '__bounded_context_name__', '__module_name__', 'application', 'events', '__bounded_context_name__-updated-__module_names__.event.ts'],
    ],
    updateAndIncrement: [
        ['src', '@app', '__bounded_context_name__', '__module_name__', 'application', 'update', '__bounded_context_name__-update-and-increment-__module_names__.command-handler.spec.ts'],
        ['src', '@app', '__bounded_context_name__', '__module_name__', 'application', 'update', '__bounded_context_name__-update-and-increment-__module_names__.command-handler.ts'],
        ['src', '@app', '__bounded_context_name__', '__module_name__', 'application', 'update', '__bounded_context_name__-update-and-increment-__module_names__.command.ts'],
        ['src', '@app', '__bounded_context_name__', '__module_name__', 'application', 'update', '__bounded_context_name__-update-and-increment-__module_names__.service.spec.ts'],
        ['src', '@app', '__bounded_context_name__', '__module_name__', 'application', 'update', '__bounded_context_name__-update-and-increment-__module_names__.service.ts'],
        ['src', '@app', '__bounded_context_name__', '__module_name__', 'application', 'events', '__bounded_context_name__-updated-and-incremented-__module_name__.event.ts'],
        ['src', '@app', '__bounded_context_name__', '__module_name__', 'application', 'events', '__bounded_context_name__-updated-and-incremented-__module_names__.event-handler.ts'],
        ['src', '@app', '__bounded_context_name__', '__module_name__', 'application', 'events', '__bounded_context_name__-updated-and-incremented-__module_names__.event.ts'],
    ],
    upsert: [
        ['src', '@api', '__bounded_context_name__', '__module_name__', 'controllers', '__bounded_context_name__-upsert-__module_name__.controller.spec.ts'],
        ['src', '@api', '__bounded_context_name__', '__module_name__', 'controllers', '__bounded_context_name__-upsert-__module_name__.controller.ts'],
        ['src', '@api', '__bounded_context_name__', '__module_name__', 'handlers', '__bounded_context_name__-upsert-__module_name__.handler.spec.ts'],
        ['src', '@api', '__bounded_context_name__', '__module_name__', 'handlers', '__bounded_context_name__-upsert-__module_name__.handler.ts'],
        ['src', '@api', '__bounded_context_name__', '__module_name__', 'resolvers', '__bounded_context_name__-upsert-__module_name__.resolver.spec.ts'],
        ['src', '@api', '__bounded_context_name__', '__module_name__', 'resolvers', '__bounded_context_name__-upsert-__module_name__.resolver.ts'],
        ['src', '@app', '__bounded_context_name__', '__module_name__', 'application', 'upsert'],
        ['src', '@app', '__bounded_context_name__', '__module_name__', 'application', 'upsert', '__bounded_context_name__-upsert-__module_name__.command-handler.spec.ts'],
        ['src', '@app', '__bounded_context_name__', '__module_name__', 'application', 'upsert', '__bounded_context_name__-upsert-__module_name__.command-handler.ts'],
        ['src', '@app', '__bounded_context_name__', '__module_name__', 'application', 'upsert', '__bounded_context_name__-upsert-__module_name__.command.ts'],
        ['src', '@app', '__bounded_context_name__', '__module_name__', 'application', 'upsert', '__bounded_context_name__-upsert-__module_name__.service.spec.ts'],
        ['src', '@app', '__bounded_context_name__', '__module_name__', 'application', 'upsert', '__bounded_context_name__-upsert-__module_name__.service.ts'],
    ],
};

// --- Resolve pattern paths with actual names ---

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

// --- Public API ---

/**
 * Check if a file path is not in the excluded files list.
 * Port of `notInArray` helper — concatenates path segments and checks membership.
 */
export function notInArray(
  items: null | string[] | undefined,
  file: string,
): boolean {
  if (!Array.isArray(items)) return true;
  return !items.includes(file);
}

/**
 * Check if a path is allowed based on excluded files and excluded operations.
 * Port of `isAllowPath` block helper.
 */
export function isAllowPath(
  excludedFiles: string[] | undefined,
  excludedOperations: string[] | undefined,
  boundedContextName: string,
  moduleName: string,
  moduleNames: string,
  operation: string,
  ...pathSegments: string[]
): boolean {
  const filePath = path.join(...pathSegments);

  // Check excluded files
  if (
    Array.isArray(excludedFiles) &&
    excludedFiles.length > 0 &&
    excludedFiles.includes(filePath)
  )
    return false;

  // Check excluded operations
  if (Array.isArray(excludedOperations) && excludedOperations.length > 0) {
    const patterns = OPERATIONS_PATTERN_PATHS[operation];
    if (patterns) {
      const resolved = resolvePatternPaths(
        patterns,
        boundedContextName,
        moduleName,
        moduleNames,
      );
      if (excludedOperations.includes(operation) && resolved.has(filePath)) {
        return false;
      }
    }
  }

  return true;
}

/**
 * Check if a target path should be allowed during file generation.
 * Used by file-manager.ts to filter excluded files/operations.
 */
export function isFilePathAllowed(
  targetPath: string,
  excludedFiles: string[],
  excludedOperations: string[],
  boundedContextName: string,
  moduleName: string,
  moduleNames: string,
): boolean {
  // Normalize to forward slashes for consistent comparison
  const normalizedPath = targetPath.split(path.sep).join('/');

  // Check excluded files
  if (excludedFiles.length > 0) {
    for (const excluded of excludedFiles) {
      if (normalizedPath === excluded || normalizedPath.endsWith(excluded)) {
        return false;
      }

      // Support glob-like patterns (e.g., 'src/@app/**')
      if (excluded.endsWith('/**')) {
        const prefix = excluded.slice(0, -3);
        if (normalizedPath.startsWith(prefix)) {
          return false;
        }
      }
    }
  }

  // Check excluded operations
  if (excludedOperations.length > 0) {
    for (const operation of excludedOperations) {
      const patterns = OPERATIONS_PATTERN_PATHS[operation];
      if (!patterns) continue;

      const resolved = resolvePatternPaths(
        patterns,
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
  }

  return true;
}
