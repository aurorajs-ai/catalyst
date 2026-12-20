import { createHash } from 'node:crypto';

import type { AuroraProperty, AuroraSchema } from '../domain/types.ts';

export interface PropertyDiff {
  changes?: Record<string, { sheet: unknown; yaml: unknown }>;
  name: string;
  sheetValue?: AuroraProperty;
  type: 'added' | 'modified' | 'removed';
  yamlValue?: AuroraProperty;
}

export interface SchemaDiff {
  hasChanges: boolean;
  metadataChanges: Record<string, { sheet: unknown; yaml: unknown }>;
  moduleName: string;
  pivotsChanged: string[];
  propertiesAdded: PropertyDiff[];
  propertiesModified: PropertyDiff[];
  propertiesRemoved: PropertyDiff[];
}

export function hashProperty(property: AuroraProperty): string {
  const normalized = normalizeProperty(property);
  // Sort the keys, do NOT pass them to `JSON.stringify`: its second argument is
  // an allowlist applied at EVERY level, so the top-level key list was silently
  // dropping every nested key with a different name — a changed
  // `relationship.aggregateName` hashed the same as the original.
  const json = JSON.stringify(sortKeysDeep(normalized));
  return createHash('md5').update(json).digest('hex');
}

/** Stable key order at every level, so the hash depends on values, not on order. */
function sortKeysDeep(value: unknown): unknown {
  if (Array.isArray(value)) return value.map((item) => sortKeysDeep(item));

  if (value !== null && typeof value === 'object') {
    const entries = Object.entries(value as Record<string, unknown>).sort(
      ([a], [b]) => a.localeCompare(b),
    );
    return Object.fromEntries(
      entries.map(([key, nested]) => [key, sortKeysDeep(nested)]),
    );
  }

  return value;
}

/**
 * Keys no spreadsheet column carries, so a sheet can never state them.
 * Comparing them would report a difference on every one of the 76 `primaryKey`,
 * 85 `relationship.avoidConstraint` and 69 `widget` declarations in `blueprint/`,
 * on every run — and a diff that always fires carries no information. The YAML
 * stays the only source for these: the pull leaves them alone too, because a
 * field with no column is not sheet-controlled.
 */
const SHEET_BLIND_KEYS = new Set(['primaryKey']);

/**
 * Nested keys the sheet CAN state. Everything else under that key is blind.
 * Inverted on purpose for `widget`: it has a column for `type` only, and listing
 * the invisible ones instead would go stale the moment the YAML grows another
 * layout key.
 */
const SHEET_VISIBLE_NESTED_KEYS: Record<string, Set<string>> = {
  widget: new Set(['type']),
};

const SHEET_BLIND_NESTED_KEYS: Record<string, Set<string>> = {
  // A pivot lives in its own section of the sheet, parsed into `schema.pivots`,
  // never inside the relationship cell — so a sheet-derived relationship cannot
  // carry one, and comparing it would flag every many-to-many forever.
  // `avoidConstraint`, `onDelete`, `onUpdate` and `traversableInTenantScope` have no column: the YAML owns them.
  relationship: new Set(['avoidConstraint', 'onDelete', 'onUpdate', 'pivot', 'traversableInTenantScope']),
};

function normalizeProperty(property: AuroraProperty): Record<string, unknown> {
  const normalized: Record<string, unknown> = {};

  for (const [key, value] of Object.entries(property)) {
    if (value === undefined || value === null || value === '') continue;
    if (SHEET_BLIND_KEYS.has(key)) continue;

    if (typeof value === 'object' && !Array.isArray(value)) {
      const blindNested = SHEET_BLIND_NESTED_KEYS[key];
      const visibleNested = SHEET_VISIBLE_NESTED_KEYS[key];
      const nestedNormalized: Record<string, unknown> = {};
      for (const [k, v] of Object.entries(value as Record<string, unknown>)) {
        if (blindNested?.has(k)) continue;
        if (visibleNested && !visibleNested.has(k)) continue;
        if (v !== undefined && v !== null && v !== '') {
          nestedNormalized[k] = v;
        }
      }

      if (Object.keys(nestedNormalized).length > 0) {
        normalized[key] = nestedNormalized;
      }
    } else if (Array.isArray(value)) {
      if (value.length > 0) {
        normalized[key] = value;
      }
    } else {
      normalized[key] = value;
    }
  }

  return normalized;
}

export function diffSchemas(
  yamlSchema: AuroraSchema,
  sheetSchema: AuroraSchema,
): SchemaDiff {
  const diff: SchemaDiff = {
    hasChanges: false,
    metadataChanges: {},
    moduleName: yamlSchema.moduleName,
    pivotsChanged: [],
    propertiesAdded: [],
    propertiesModified: [],
    propertiesRemoved: [],
  };

  const metadataKeys: (keyof AuroraSchema)[] = [
    'version',
    'moduleName',
    'moduleNames',
    'aggregateName',
    'boundedContextName',
    'hasOAuth',
    'hasTenant',
    'description',
  ];

  for (const key of metadataKeys) {
    const yamlVal = yamlSchema[key];
    const sheetVal = sheetSchema[key];

    if (normalizeValue(yamlVal) !== normalizeValue(sheetVal)) {
      diff.metadataChanges[key] = { sheet: sheetVal, yaml: yamlVal };
      diff.hasChanges = true;
    }
  }

  // The sheet carries one checkbox for auditing, so only `isActive` is comparable.
  const yamlAuditing = yamlSchema.auditing?.isActive ?? false;
  const sheetAuditing = sheetSchema.auditing?.isActive ?? false;
  if (yamlAuditing !== sheetAuditing) {
    diff.metadataChanges['auditing.isActive'] = { sheet: sheetAuditing, yaml: yamlAuditing };
    diff.hasChanges = true;
  }

  const yamlProps = new Map<string, AuroraProperty>();
  const sheetProps = new Map<string, AuroraProperty>();

  for (const prop of yamlSchema.aggregateProperties || []) {
    yamlProps.set(prop.name, prop);
  }

  for (const prop of sheetSchema.aggregateProperties || []) {
    sheetProps.set(prop.name, prop);
  }

  // Added: in sheet, not in YAML
  for (const [name, sheetProp] of sheetProps) {
    if (!yamlProps.has(name)) {
      diff.propertiesAdded.push({
        name,
        sheetValue: sheetProp,
        type: 'added',
      });
      diff.hasChanges = true;
    }
  }

  // Removed: in YAML, not in sheet
  for (const [name, yamlProp] of yamlProps) {
    if (!sheetProps.has(name)) {
      diff.propertiesRemoved.push({
        name,
        type: 'removed',
        yamlValue: yamlProp,
      });
      diff.hasChanges = true;
    }
  }

  for (const [name, yamlProp] of yamlProps) {
    const sheetProp = sheetProps.get(name);
    if (!sheetProp) continue;

    const yamlHash = hashProperty(yamlProp);
    const sheetHash = hashProperty(sheetProp);

    if (yamlHash !== sheetHash) {
      const changes = findPropertyChanges(yamlProp, sheetProp);
      diff.propertiesModified.push({
        changes,
        name,
        sheetValue: sheetProp,
        type: 'modified',
        yamlValue: yamlProp,
      });
      diff.hasChanges = true;
    }
  }

  return diff;
}

function findPropertyChanges(
  yamlProp: AuroraProperty,
  sheetProp: AuroraProperty,
): Record<string, { sheet: unknown; yaml: unknown }> {
  const changes: Record<string, { sheet: unknown; yaml: unknown }> = {};

  const allKeys = new Set([
    ...Object.keys(sheetProp),
    ...Object.keys(yamlProp),
  ]);

  for (const key of allKeys) {
    if (SHEET_BLIND_KEYS.has(key)) continue;

    const yamlVal = (yamlProp as unknown as Record<string, unknown>)[key];
    const sheetVal = (sheetProp as unknown as Record<string, unknown>)[key];

    // Strip the nested keys the sheet cannot state, or a relationship with a real
    // change also reports a phantom one dumping its whole pivot block.
    const blindNested = SHEET_BLIND_NESTED_KEYS[key];
    if (normalizeValue(yamlVal, blindNested) !== normalizeValue(sheetVal, blindNested)) {
      changes[key] = { sheet: sheetVal, yaml: yamlVal };
    }
  }

  return changes;
}

function normalizeValue(value: unknown, blindNested?: Set<string>): string {
  if (value === undefined || value === null || value === '') return '';

  if (typeof value === 'object') {
    const visible =
      blindNested && !Array.isArray(value)
        ? Object.fromEntries(
            Object.entries(value as Record<string, unknown>).filter(
              ([key]) => !blindNested.has(key),
            ),
          )
        : value;
    // Deep-sorted, same as `hashProperty`: without it a key-order difference
    // alone reads as a change.
    return JSON.stringify(sortKeysDeep(visible));
  }

  return String(value);
}

export function formatDiff(diff: SchemaDiff): string {
  const lines: string[] = [];

  if (!diff.hasChanges) {
    lines.push(`${diff.moduleName}: No changes detected`);
    return lines.join('\n');
  }

  lines.push(`\n--- ${diff.moduleName} ---`);

  if (Object.keys(diff.metadataChanges).length > 0) {
    lines.push('\nMetadata Changes:');
    for (const [key, { sheet, yaml }] of Object.entries(
      diff.metadataChanges,
    )) {
      lines.push(
        `  ${key}:`,
        `    YAML:  ${formatValue(yaml)}`,
        `    Sheet: ${formatValue(sheet)}`,
      );
    }
  }

  if (diff.propertiesAdded.length > 0) {
    lines.push('\n+ Added Properties (in Sheet, not in YAML):');
    for (const prop of diff.propertiesAdded) {
      lines.push(`  + ${prop.name} (${prop.sheetValue?.type})`);
    }
  }

  if (diff.propertiesRemoved.length > 0) {
    lines.push('\n- Removed Properties (in YAML, not in Sheet):');
    for (const prop of diff.propertiesRemoved) {
      lines.push(`  - ${prop.name} (${prop.yamlValue?.type})`);
    }
  }

  if (diff.propertiesModified.length > 0) {
    lines.push('\n~ Modified Properties:');
    for (const prop of diff.propertiesModified) {
      lines.push(`  ~ ${prop.name}:`);
      if (prop.changes) {
        for (const [key, { sheet, yaml }] of Object.entries(prop.changes)) {
          lines.push(
            `      ${key}: "${formatValue(yaml)}" -> "${formatValue(sheet)}"`,
          );
        }
      }
    }
  }

  return lines.join('\n');
}

function formatValue(value: unknown): string {
  if (value === undefined || value === null) return '(empty)';
  if (typeof value === 'object') return JSON.stringify(value);
  return String(value);
}

export function formatDiffSummary(diffs: SchemaDiff[]): string {
  const lines: string[] = [];
  const changed = diffs.filter((d) => d.hasChanges);
  const unchanged = diffs.filter((d) => !d.hasChanges);

  lines.push('\n========================================', '           DIFF SUMMARY', '========================================\n', `Total modules: ${diffs.length}`, `Changed: ${changed.length}`, `Unchanged: ${unchanged.length}`);

  if (changed.length > 0) {
    lines.push('\nModules with changes:');
    for (const diff of changed) {
      const adds = diff.propertiesAdded.length;
      const removes = diff.propertiesRemoved.length;
      const mods = diff.propertiesModified.length;
      const meta = Object.keys(diff.metadataChanges).length;

      const parts: string[] = [];
      if (adds) parts.push(`+${adds}`);
      if (removes) parts.push(`-${removes}`);
      if (mods) parts.push(`~${mods}`);
      if (meta) parts.push(`meta:${meta}`);

      lines.push(`  ${diff.moduleName}: ${parts.join(', ')}`);
    }
  }

  return lines.join('\n');
}
