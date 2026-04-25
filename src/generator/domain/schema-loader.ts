/**
 * Loads and validates module definition schemas from YAML files.
 * Replaces aurora-cli's YamlManager.
 */

import fs from 'node:fs';
import path from 'node:path';
import YAML from 'yaml';

import type { ModuleDefinitionSchema, Property } from './model.js';

import { DETAIL_MODE, GENDER, SCHEMA_DEFINITION_EXTENSION } from './config.js';

/**
 * Load a module definition schema from a YAML file.
 *
 * Expected path: `{cwd}/cliter/{boundedContext}/{moduleName}.aurora.yaml`
 */
export function loadSchema(
  boundedContextName: string,
  moduleName: string,
  cwd: string = process.cwd(),
): ModuleDefinitionSchema {
  const yamlPath = path.join(
    cwd,
    'cliter',
    boundedContextName,
    moduleName + SCHEMA_DEFINITION_EXTENSION,
  );

  if (!fs.existsSync(yamlPath)) {
    throw new Error(`Schema file not found: ${yamlPath}`);
  }

  const raw = fs.readFileSync(yamlPath, 'utf8');
  const parsed = YAML.parse(raw) as Record<string, unknown>;

  validateSchema(parsed);

  return addDefaults(parsed as unknown as ModuleDefinitionSchema);
}

/**
 * Save a module definition schema back to a YAML file.
 */
export function saveSchema(
  schema: ModuleDefinitionSchema,
  cwd: string = process.cwd(),
): void {
  const dir = path.join(cwd, 'cliter', schema.boundedContextName);

  if (!fs.existsSync(dir)) {
    fs.mkdirSync(dir, { recursive: true });
  }

  const yamlStr = YAML.stringify(stripDefaults(schema), {
    lineWidth: 0,
  });

  fs.writeFileSync(
    path.join(dir, `${schema.moduleName}${SCHEMA_DEFINITION_EXTENSION}`),
    yamlStr,
    'utf8',
  );
}

/**
 * Parse a "boundedContext/moduleName" flag into its parts.
 */
export function parseBoundedContextModule(input: string): {
  boundedContextName: string;
  moduleName: string;
} {
  const [boundedContextName, moduleName] = input.split('/');

  if (!boundedContextName || !moduleName) {
    throw new Error(
      `Invalid format "${input}". Expected: bounded-context/module`,
    );
  }

  return { boundedContextName, moduleName };
}

// ─── Internal ───────────────────────────────────────────────────────

function validateSchema(obj: Record<string, unknown>): void {
  const required: Array<[string, string]> = [
    ['boundedContextName', 'string'],
    ['moduleName', 'string'],
    ['moduleNames', 'string'],
    ['aggregateName', 'string'],
    ['hasOAuth', 'boolean'],
    ['hasTenant', 'boolean'],
    ['hasAuditing', 'boolean'],
  ];

  for (const [field, expectedType] of required) {
    if (typeof obj[field] !== expectedType) {
      throw new TypeError(
        `YAML schema error: "${field}" must be a ${expectedType} (got ${typeof obj[field]})`,
      );
    }
  }

  validateFrontBlock(obj);
}

function validateFrontBlock(obj: Record<string, unknown>): void {
  const front = obj.front;
  if (front === undefined || front === null) return;

  if (typeof front !== 'object' || Array.isArray(front)) {
    throw new TypeError(
      `YAML schema error in "${String(obj.moduleName)}": "front" must be an object`,
    );
  }

  const frontObj = front as Record<string, unknown>;
  const validDetailModes = [DETAIL_MODE.VIEW, DETAIL_MODE.DIALOG];
  if (
    frontObj.detailMode !== undefined &&
    !validDetailModes.includes(frontObj.detailMode as (typeof validDetailModes)[number])
  ) {
    throw new TypeError(
      `YAML schema error in "${String(obj.moduleName)}": "front.detailMode" must be one of ${validDetailModes.map(v => `'${v}'`).join(' | ')} (got ${JSON.stringify(frontObj.detailMode)})`,
    );
  }
}

function applyPropertyDefaults(properties: Property[]): void {
  for (const property of properties) {
    // UUID id properties default to length 36
    if (property.type === 'id' && property.length === undefined) {
      property.length = 36;
    }

    // Also apply to pivot properties in many-to-many relationships
    if (
      property.type === 'relationship' &&
      property.relationship?.type === 'many-to-many' &&
      Array.isArray(property.relationship.pivot?.aggregateProperties)
    ) {
      applyPropertyDefaults(property.relationship.pivot.aggregateProperties);
    }
  }
}

function addDefaults(schema: ModuleDefinitionSchema): ModuleDefinitionSchema {
  if (Array.isArray(schema.aggregateProperties)) {
    applyPropertyDefaults(schema.aggregateProperties);
  }

  return {
    ...schema,
    additionalApis: schema.additionalApis ?? [],
    excludedFiles: schema.excludedFiles ?? [],
    excludedOperations: schema.excludedOperations ?? [],
    front: {
      ...schema.front,
      detailMode: schema.front?.detailMode ?? DETAIL_MODE.VIEW,
      // Default grammatical gender to `masculine` when unspecified, so
      // generators can always read `schema.front.gender` without a nullish
      // fallback. Stripped back out by `stripDefaults` before persisting.
      gender: schema.front?.gender ?? GENDER.MASCULINE,
    },
  };
}

function stripPropertyDefaults(properties: Property[]): void {
  for (const property of properties) {
    // Remove default length 36 from id properties — it's always implied
    if (property.type === 'id' && property.length === 36) {
      delete property.length;
    }

    if (
      property.type === 'relationship' &&
      property.relationship?.type === 'many-to-many' &&
      Array.isArray(property.relationship.pivot?.aggregateProperties)
    ) {
      stripPropertyDefaults(property.relationship.pivot.aggregateProperties);
    }
  }
}

function stripDefaults(
  schema: ModuleDefinitionSchema,
): Record<string, unknown> {
  const { ...rest } = schema;

  // Strip implied id lengths before persisting
  if (Array.isArray(rest.aggregateProperties)) {
    stripPropertyDefaults(rest.aggregateProperties);
  }

  // Remove empty arrays to keep YAML clean
  const result = rest as Record<string, unknown>;
  if (Array.isArray(result.additionalApis) && (result.additionalApis as unknown[]).length === 0) {
    delete result.additionalApis;
  }

  if (Array.isArray(result.excludedFiles) && (result.excludedFiles as unknown[]).length === 0) {
    delete result.excludedFiles;
  }

  if (Array.isArray(result.excludedOperations) && (result.excludedOperations as unknown[]).length === 0) {
    delete result.excludedOperations;
  }

  // Strip implied `front.*` defaults. If `front` becomes empty afterwards,
  // drop it entirely so round-trip (load → save) produces the same YAML for
  // modules that never declared any front fields.
  if (result.front && typeof result.front === 'object') {
    const front = result.front as Record<string, unknown>;
    if (front.gender === GENDER.MASCULINE) {
      delete front.gender;
    }

    if (front.detailMode === DETAIL_MODE.VIEW) {
      delete front.detailMode;
    }

    if (Object.keys(front).length === 0) {
      delete result.front;
    }
  }

  return result;
}
