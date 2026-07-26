/** Loads and validates module definition schemas from YAML files. */

import fs from 'node:fs';
import path from 'node:path';
import YAML from 'yaml';

import type { ModuleDefinitionSchema, Property } from './model.js';

import {
  DETAIL_MODE,
  DIALOG_WIDTH,
  DRIZZLE_COLUMNS,
  GENDER,
  SCHEMA_DEFINITION_EXTENSION,
} from './config.js';

/**
 * Canonical runtime vocabulary of `PropertyType`. Derived from
 * `DRIZZLE_COLUMNS` (which carries exactly the scalar/array types — no
 * `relation`-owning, vestigial `manyToMany`-style keys some OTHER type-keyed
 * maps still carry for historical reasons) plus `'relationship'`, the one
 * `PropertyType` member that never gets a Drizzle column (it IS the relation).
 * `PropertyType` itself is a compile-time-only union — it has no runtime
 * representation — so this Set is the load-bearing single source of truth a
 * loaded YAML's `type` string is checked against.
 */
const VALID_PROPERTY_TYPES: ReadonlySet<string> = new Set([
  'relationship',
  ...Object.keys(DRIZZLE_COLUMNS),
]);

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
  validatePropertyTypes(
    obj.aggregateProperties,
    obj.boundedContextName as string,
    obj.moduleName as string,
  );
}

/** Actionable, load-time rejection of an unrecognized `type` value — see `VALID_PROPERTY_TYPES`. */
function throwUnknownPropertyType(propertyPath: string, type: unknown): never {
  const validTypesList = [...VALID_PROPERTY_TYPES].sort().join(', ');
  const remedy =
    type === 'encrypted'
      ? '"encrypted" was retired — no runtime handler ever existed for it (it was silently stored as plaintext). Use "varchar" (plaintext, same storage) or "secret" (masked-on-read), depending on intent.'
      : 'use one of the valid types listed above.';

  throw new TypeError(
    `YAML schema error in "${propertyPath}": unknown property type "${String(type)}". Valid types: ${validTypesList}. Remedy: ${remedy}`,
  );
}

/**
 * Fail-fast guard: every declared `property.type` (including array element
 * types and types nested inside a many-to-many pivot's own
 * `aggregateProperties`) MUST be a member of `VALID_PROPERTY_TYPES`.
 *
 * Without this guard an unrecognized type (e.g. the retired `encrypted`, or
 * any typo) sails through `loadSchema` untouched and only surfaces DURING
 * codegen — as either an inactionable `TypeError` (`DRIZZLE_COLUMNS[type] is
 * not a function`) or, worse, a silent `undefined` written into a generated
 * file (`JAVASCRIPT_TYPES[type]` returns `undefined` for an unknown key).
 * Rejecting at load time, before any file is written, names the exact
 * offending field and gives a remedy instead.
 */
function validatePropertyTypes(
  properties: unknown,
  boundedContextName: string,
  moduleName: string,
): void {
  if (!Array.isArray(properties)) return;

  for (const raw of properties as Record<string, unknown>[]) {
    const { type } = raw;
    const propertyPath = `${boundedContextName}/${moduleName}.${String(raw.name)}`;

    if (!VALID_PROPERTY_TYPES.has(type as string)) {
      throwUnknownPropertyType(propertyPath, type);
    }

    if (type === 'array') {
      const arrayOptions = raw.arrayOptions as Record<string, unknown> | undefined;
      const elementType = arrayOptions?.type;
      if (
        elementType !== undefined &&
        !VALID_PROPERTY_TYPES.has(elementType as string)
      ) {
        throwUnknownPropertyType(`${propertyPath}[]`, elementType);
      }
    }

    if (type === 'relationship') {
      const relationship = raw.relationship as Record<string, unknown> | undefined;
      const pivot = relationship?.pivot as Record<string, unknown> | undefined;
      if (Array.isArray(pivot?.aggregateProperties)) {
        validatePropertyTypes(
          pivot.aggregateProperties,
          String(pivot.boundedContextName ?? boundedContextName),
          String(pivot.moduleName ?? moduleName),
        );
      }
    }
  }
}

function validateFrontBlock(obj: Record<string, unknown>): void {
  const {front} = obj;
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

  // DIALOG_WIDTH keys (SM/MD/LG/XL/FULL) map 1:1 to the lowercase tokens —
  // derive the valid-token list from it instead of duplicating the enum.
  const validDialogWidths = Object.keys(DIALOG_WIDTH).map((key) =>
    key.toLowerCase(),
  );
  if (
    frontObj.dialogWidth !== undefined &&
    !validDialogWidths.includes(frontObj.dialogWidth as string)
  ) {
    throw new TypeError(
      `YAML schema error in "${String(obj.moduleName)}": "front.dialogWidth" must be one of ${validDialogWidths.map((v) => `'${v}'`).join(' | ')} (got ${JSON.stringify(frontObj.dialogWidth)})`,
    );
  }
}

function applyPropertyDefaults(properties: Property[]): void {
  for (const property of properties) {
    // UUID id properties default to length 36
    if (property.type === 'id' && property.length === undefined) {
      property.length = 36;
    }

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
      // Default `md` — the DIALOG_WIDTH const map holds token→class strings,
      // not tokens, so the default token itself is the literal (mirrors the
      // `detailMode` default above, which IS a DETAIL_MODE value). Stripped
      // by `stripDefaults` before persisting.
      dialogWidth: schema.front?.dialogWidth ?? 'md',
      // Default `masculine` so generators can read `schema.front.gender` without a nullish
      // fallback. Stripped by `stripDefaults` before persisting.
      gender: schema.front?.gender ?? GENDER.MASCULINE,
    },
  };
}

function stripPropertyDefaults(properties: Property[]): void {
  for (const property of properties) {
    // Length 36 on `id` is implied — strip before persisting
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

  // Strip implied `front.*` defaults; drop `front` entirely if empty so load → save round-trips
  // produce the same YAML for modules that never declared any front fields.
  if (result.front && typeof result.front === 'object') {
    const front = result.front as Record<string, unknown>;
    if (front.gender === GENDER.MASCULINE) {
      delete front.gender;
    }

    if (front.detailMode === DETAIL_MODE.VIEW) {
      delete front.detailMode;
    }

    if (front.dialogWidth === 'md') {
      delete front.dialogWidth;
    }

    if (Object.keys(front).length === 0) {
      delete result.front;
    }
  }

  return result;
}
