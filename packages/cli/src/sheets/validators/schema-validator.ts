import type {
  AuroraProperty,
  AuroraSchema,
  ModuleSheetData,
  SheetPropertyRow,
} from '../domain/types.js';

import { VALID_PROPERTY_TYPES } from '../../generator/domain/config.js';
import { parseBooleanValue } from '../domain/types.js';

export interface ValidationError {
  field: string;
  message: string;
  severity: 'error' | 'warning';
}

export interface ValidationResult {
  errors: ValidationError[];
  isValid: boolean;
  warnings: ValidationError[];
}

/**
 * Human-readable rendering of the canonical type vocabulary, for error
 * messages only. The check itself goes against `VALID_PROPERTY_TYPES`: sheets
 * MUST accept exactly what `catalyst generate` accepts, or a push lets through
 * a YAML that only breaks on the next generate.
 */
const VALID_TYPES_LIST = [...VALID_PROPERTY_TYPES].sort().join(', ');

const VALID_INDEX_TYPES = ['index', 'unique'];

const CAMEL_CASE_REGEX = /^[a-z][a-zA-Z0-9]*$/;

export function validateSchema(schema: AuroraSchema): ValidationResult {
  const errors: ValidationError[] = [];
  const warnings: ValidationError[] = [];

  if (!schema.moduleName) {
    errors.push({
      field: 'moduleName',
      message: 'Module name is required',
      severity: 'error',
    });
  } else if (!CAMEL_CASE_REGEX.test(schema.moduleName)) {
    warnings.push({
      field: 'moduleName',
      message: `Module name "${schema.moduleName}" should be camelCase`,
      severity: 'warning',
    });
  }

  if (!schema.aggregateName) {
    errors.push({
      field: 'aggregateName',
      message: 'Aggregate name is required',
      severity: 'error',
    });
  }

  if (!schema.boundedContextName) {
    errors.push({
      field: 'boundedContextName',
      message: 'Bounded context name is required',
      severity: 'error',
    });
  }

  if (!schema.aggregateProperties || schema.aggregateProperties.length === 0) {
    errors.push({
      field: 'aggregateProperties',
      message: 'At least one property is required',
      severity: 'error',
    });
  } else {
    const propertyMap = new Map<string, boolean>();
    let hasPrimaryKey = false;

    for (const prop of schema.aggregateProperties) {
      const propErrors = validateProperty(prop, propertyMap);
      errors.push(...propErrors.filter((e) => e.severity === 'error'));
      warnings.push(...propErrors.filter((e) => e.severity === 'warning'));

      if (prop.primaryKey) hasPrimaryKey = true;
      propertyMap.set(prop.name, prop.isI18n ?? false);
    }

    if (!hasPrimaryKey) {
      errors.push({
        field: 'aggregateProperties',
        message: 'At least one primary key is required',
        severity: 'error',
      });
    }
  }

  return {
    errors,
    isValid: errors.length === 0,
    warnings,
  };
}

/**
 * Checks the property's own `type` AND its array element type against the
 * canonical vocabulary. `schema-loader.ts` checks both too (and throws
 * `unknown property type "…[]"` for the element one), so leaving either ungated
 * here would let a typo survive the push and break the next generate — the exact
 * failure this validator exists to prevent.
 */
function validatePropertyType(prop: AuroraProperty): ValidationError[] {
  if (!prop.type) {
    return [
      {
        field: `property.${prop.name}.type`,
        message: 'Property type is required',
        severity: 'error',
      },
    ];
  }

  const errors: ValidationError[] = [];

  if (!VALID_PROPERTY_TYPES.has(prop.type)) {
    errors.push({
      field: `property.${prop.name}.type`,
      message: `Invalid type "${prop.type}". Valid types: ${VALID_TYPES_LIST}`,
      severity: 'error',
    });
  }

  const elementType = prop.arrayOptions?.type;
  if (elementType && !VALID_PROPERTY_TYPES.has(elementType)) {
    errors.push({
      field: `property.${prop.name}.arrayOptions.type`,
      message: `Invalid array element type "${elementType}". Valid types: ${VALID_TYPES_LIST}`,
      severity: 'error',
    });
  }

  return errors;
}

export function validateProperty(
  prop: AuroraProperty,
  existingProperties?: Map<string, boolean>,
): ValidationError[] {
  const errors: ValidationError[] = [];

  if (prop.name) {
    if (!CAMEL_CASE_REGEX.test(prop.name)) {
      errors.push({
        field: `property.${prop.name}`,
        message: `Property name "${prop.name}" should be camelCase`,
        severity: 'warning',
      });
    }

    if (existingProperties?.has(prop.name)) {
      const existingIsI18n = existingProperties.get(prop.name);
      const currentIsI18n = prop.isI18n ?? false;

      if (existingIsI18n === currentIsI18n) {
        errors.push({
          field: `property.${prop.name}`,
          message: `Duplicate property name "${prop.name}"`,
          severity: 'error',
        });
      }
    }
  } else {
    errors.push({
      field: 'property',
      message: 'Property name is required',
      severity: 'error',
    });
  }

  errors.push(...validatePropertyType(prop));

  if (
    prop.type === 'enum' &&
    (!prop.enumOptions || prop.enumOptions.length === 0)
  ) {
    errors.push({
      field: `property.${prop.name}.enumOptions`,
      message: 'Enum type requires enumOptions',
      severity: 'error',
    });
  }

  if (prop.type === 'array' && !prop.arrayOptions?.type) {
    errors.push({
      field: `property.${prop.name}.arrayOptions`,
      message: 'Array type requires arrayOptions.type',
      severity: 'error',
    });
  }

  if (prop.type === 'varchar' && !prop.maxLength) {
    errors.push({
      field: `property.${prop.name}.maxLength`,
      message: 'Varchar type should specify maxLength',
      severity: 'warning',
    });
  }

  if (prop.type === 'decimal' && !prop.decimals) {
    errors.push({
      field: `property.${prop.name}.decimals`,
      message: 'Decimal type should specify decimals [precision, scale]',
      severity: 'warning',
    });
  }

  if (prop.index && !VALID_INDEX_TYPES.includes(prop.index)) {
    errors.push({
      field: `property.${prop.name}.index`,
      message: `Invalid index type "${prop.index}". Valid: ${VALID_INDEX_TYPES.join(', ')}`,
      severity: 'error',
    });
  }

  if (prop.type === 'relationship' && !prop.relationship) {
    errors.push({
      field: `property.${prop.name}.relationship`,
      message: 'Relationship type requires relationship configuration',
      severity: 'error',
    });
  }

  if (prop.relationship) {
    if (!prop.relationship.type) {
      errors.push({
        field: `property.${prop.name}.relationship.type`,
        message: 'Relationship type is required',
        severity: 'error',
      });
    }

    if (!prop.relationship.aggregateName) {
      errors.push({
        field: `property.${prop.name}.relationship.aggregateName`,
        message: 'Relationship aggregateName is required',
        severity: 'error',
      });
    }

    if (!prop.relationship.modulePath) {
      errors.push({
        field: `property.${prop.name}.relationship.modulePath`,
        message: 'Relationship modulePath is required',
        severity: 'error',
      });
    }
  }

  return errors;
}

/**
 * Refuses the `createOnly` combinations that a SINGLE sheet row can express
 * by itself — `readonly`/`createOnly`/`primaryKey`/`type` are all plain
 * checkbox-or-text columns on the same row, so ticking two of them is one
 * click, not a cross-row edit. Mirrors three of the six load-time rules in
 * `schema-loader.ts`'s `validateAndNormalizePropertyFlags`, scoped to what a
 * row alone can produce:
 *
 * - `readOnly` + `createOnly` together (mutually exclusive);
 * - `createOnly` on a `type: "relationship"` property (many-to-many, or a
 *   one-to-many/one-to-one navigation property — a many-to-one FK is
 *   `type: "id"` and is unaffected);
 * - `createOnly` on the primary key.
 *
 * Deliberately NOT covered here (left to the load-time gate, i.e. the next
 * `catalyst generate`): `isI18n` + `createOnly` — also single-row-expressible,
 * but out of this round's scope, and the `createOnly` + `upsert`-exclusion
 * rule, which needs the MODULE-level `excludedOperations` and can never be
 * decided from one property row.
 */
export function validateCreateOnlyRowCombination(
  prop: AuroraProperty,
): ValidationError[] {
  const errors: ValidationError[] = [];

  if (prop.createOnly && prop.readOnly) {
    errors.push({
      field: `property.${prop.name}`,
      message: `Property "${prop.name}" declares BOTH "readOnly" and "createOnly" — they are mutually exclusive, declare only one.`,
      severity: 'error',
    });
  }

  if (prop.createOnly && prop.type === 'relationship') {
    errors.push({
      field: `property.${prop.name}.createOnly`,
      message: `Property "${prop.name}" declares "createOnly" on a "relationship"-typed property (many-to-many, or a one-to-many/one-to-one navigation) — "createOnly" has no enforcement point there. Drop "createOnly", or use it on a many-to-one FK (type: "id" with a relationship block) instead.`,
      severity: 'error',
    });
  }

  if (prop.createOnly && prop.primaryKey) {
    errors.push({
      field: `property.${prop.name}.createOnly`,
      message: `Property "${prop.name}" declares "createOnly" on the primary key — it is never writable through the update-by-id route by construction, so drop "createOnly".`,
      severity: 'error',
    });
  }

  return errors;
}

export function validateSheetData(data: ModuleSheetData): ValidationResult {
  const errors: ValidationError[] = [];
  const warnings: ValidationError[] = [];

  if (!data.metadata.moduleName) {
    errors.push({
      field: 'metadata.moduleName',
      message: 'Module name is required in sheet',
      severity: 'error',
    });
  }

  if (!data.metadata.aggregateName) {
    errors.push({
      field: 'metadata.aggregateName',
      message: 'Aggregate name is required in sheet',
      severity: 'error',
    });
  }

  if (data.properties.length === 0) {
    errors.push({
      field: 'properties',
      message: 'At least one property row is required',
      severity: 'error',
    });
  } else {
    const propertyMap = new Map<string, boolean>();

    for (const row of data.properties) {
      const rowErrors = validatePropertyRow(row, propertyMap);
      errors.push(...rowErrors.filter((e) => e.severity === 'error'));
      warnings.push(...rowErrors.filter((e) => e.severity === 'warning'));
      if (row.name) propertyMap.set(row.name, parseBooleanValue(row.isI18n));
    }
  }

  return {
    errors,
    isValid: errors.length === 0,
    warnings,
  };
}

export function validatePropertyRow(
  row: SheetPropertyRow,
  existingProperties?: Map<string, boolean>,
): ValidationError[] {
  const errors: ValidationError[] = [];

  if (!row.name) {
    errors.push({
      field: 'row',
      message: 'Property name is required',
      severity: 'error',
    });
    return errors;
  }

  if (!CAMEL_CASE_REGEX.test(row.name)) {
    errors.push({
      field: `row.${row.name}`,
      message: `Property name "${row.name}" should be camelCase`,
      severity: 'warning',
    });
  }

  if (existingProperties?.has(row.name)) {
    const existingIsI18n = existingProperties.get(row.name);
    const currentIsI18n = parseBooleanValue(row.isI18n);

    if (existingIsI18n === currentIsI18n) {
      errors.push({
        field: `row.${row.name}`,
        message: `Duplicate property name "${row.name}"`,
        severity: 'error',
      });
    }
  }

  if (!row.type) {
    errors.push({
      field: `row.${row.name}.type`,
      message: 'Type is required',
      severity: 'error',
    });
  } else if (!VALID_PROPERTY_TYPES.has(row.type)) {
    errors.push({
      field: `row.${row.name}.type`,
      message: `Invalid type "${row.type}". Valid types: ${VALID_TYPES_LIST}`,
      severity: 'error',
    });
  }

  if (row.type === 'enum' && !row.enumOptions) {
    errors.push({
      field: `row.${row.name}.enumOptions`,
      message: 'Enum requires enumOptions',
      severity: 'error',
    });
  }

  if (row.type === 'array' && !row['arrayOptions.type']) {
    errors.push({
      field: `row.${row.name}.arrayOptions`,
      message: 'Array requires arrayOptions.type',
      severity: 'error',
    });
  }

  const elementType = row.subtype || row['arrayOptions.type'];
  if (elementType && !VALID_PROPERTY_TYPES.has(elementType)) {
    errors.push({
      field: `row.${row.name}.arrayOptions.type`,
      message: `Invalid array element type "${elementType}". Valid types: ${VALID_TYPES_LIST}`,
      severity: 'error',
    });
  }

  return errors;
}

export function formatValidationResult(result: ValidationResult): string {
  const lines: string[] = [];

  if (result.isValid) {
    lines.push('Validation passed');
  } else {
    lines.push('Validation failed');
  }

  if (result.errors.length > 0) {
    lines.push('\nErrors:');
    for (const err of result.errors) {
      lines.push(`  ${err.field}: ${err.message}`);
    }
  }

  if (result.warnings.length > 0) {
    lines.push('\nWarnings:');
    for (const warn of result.warnings) {
      lines.push(`  ${warn.field}: ${warn.message}`);
    }
  }

  return lines.join('\n');
}
