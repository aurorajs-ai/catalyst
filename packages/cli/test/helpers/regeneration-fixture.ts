/**
 * Shared fixture for the regeneration-invariant guards
 * (`openspec/changes/pin-module-regeneration-invariants/`, design D4).
 *
 * The guarded property is CROSS-SURFACE AGREEMENT: the field schema, the
 * GraphQL SDL, the three write DTOs, the six write services and the frontend
 * form must reach the same conclusion about the SAME property. That agreement
 * only exists when every surface is driven by ONE schema, so the fixture lives
 * here instead of being re-declared per test file.
 *
 * The schemas are written to a temp directory and read back through the REAL
 * `loadSchema`, not hand-built as `ModuleDefinitionSchema` literals: the loader
 * is where `readOnly` normalization happens, and a literal would bypass it.
 *
 * `process.cwd()` is moved onto the fixture for the duration of the callback
 * because the frontend templates resolve a relation target's `displayField` by
 * loading the target schema relative to the current working directory.
 */

import { mkdirSync, rmSync, writeFileSync } from 'node:fs';
import { tmpdir } from 'node:os';
import path from 'node:path';
import YAML from 'yaml';

import type { ModuleDefinitionSchema } from '../../src/generator/domain/model.js';

import { GENDER, PROPERTY_TYPE, RELATIONSHIP_TYPE } from '../../src/generator/domain/config.js';
import { hasI18nProperties } from '../../src/generator/domain/property-filters.js';
import { loadSchema } from '../../src/generator/domain/schema-loader.js';
import { WidgetType } from '../../src/generator/domain/widget-type.js';

/** The property carrying `readOnly: true` in {@link RegenerationFixture.readOnlySchema}. */
export const READ_ONLY_PROPERTY = 'code';

/** The plain, always-writable property — the differential baseline for every negative assertion. */
export const WRITABLE_PROPERTY = 'name';

/** The relation target, in the SAME bounded context as the owner module. */
export const RELATION_TARGET_MODULE_PATH = 'iam/regen-gadget';

export interface RegenerationFixture {
  /**
   * A DISTINCT module (`regen-plain-widget` / `IamRegenPlainWidget`) built from the same properties as
   * the owner, where `code` carries no `readOnly` flag. Consumers derive type names from its own
   * aggregate name, never from the owner's.
   */
  readonly plainSchema: ModuleDefinitionSchema;
  /** Owner module: one `readOnly` scalar, one writable scalar, one same-BC many-to-one. */
  readonly readOnlySchema: ModuleDefinitionSchema;
}

const RELATION_TARGET = {
  aggregateName: 'IamRegenGadget',
  aggregateProperties: [
    { name: 'id', nullable: false, primaryKey: true, type: 'id' },
    { length: 120, name: 'name', nullable: false, type: 'varchar' },
  ],
  boundedContextName: 'iam',
  front: { displayField: 'name' },
  hasAuditing: false,
  hasOAuth: false,
  hasTenant: false,
  moduleName: 'regen-gadget',
  moduleNames: 'regen-gadgets',
};

function ownerModule(moduleName: string, aggregateName: string, readOnly: boolean): unknown {
  return {
    aggregateName,
    aggregateProperties: [
      { name: 'id', nullable: false, primaryKey: true, type: 'id' },
      { length: 120, name: WRITABLE_PROPERTY, nullable: false, type: 'varchar' },
      { length: 36, name: READ_ONLY_PROPERTY, nullable: true, ...(readOnly ? { readOnly: true } : {}), type: 'varchar' },
      {
        name: 'gadgetId',
        nullable: true,
        relationship: {
          aggregateName: 'IamRegenGadget',
          avoidConstraint: false,
          field: 'gadget',
          key: 'id',
          modulePath: RELATION_TARGET_MODULE_PATH,
          type: 'many-to-one',
        },
        type: 'id',
        widget: { type: 'search-select' },
      },
    ],
    boundedContextName: 'iam',
    front: { displayField: 'name' },
    hasAuditing: false,
    hasOAuth: false,
    hasTenant: false,
    moduleName,
    moduleNames: `${moduleName}s`,
  };
}

/** Mirror of the runtime `templateData` bag in `handler-utils.ts::buildOptions`. */
export function buildTemplateData(schema: ModuleDefinitionSchema): Record<string, unknown> {
  return {
    gender: GENDER,
    genderKey: schema.front?.gender === GENDER.FEMININE ? 'F' : 'M',
    i18nStrategy: schema.i18nStrategy ?? 'embedded',
    isI18n: hasI18nProperties(schema.aggregateProperties),
    propertyType: PROPERTY_TYPE,
    relationshipType: RELATIONSHIP_TYPE,
    schema,
    widgetType: WidgetType,
  };
}

/**
 * Materializes the fixture on disk, moves `process.cwd()` onto it, runs `run`,
 * and always restores the previous cwd and removes the temp directory.
 */
export function withRegenerationFixture<T>(run: (fixture: RegenerationFixture) => T): T {
  const root = path.join(tmpdir(), `aurora-regen-invariants-${process.pid}-${Date.now()}`);
  const schemaDir = path.join(root, 'blueprint', 'iam');
  mkdirSync(schemaDir, { recursive: true });
  writeFileSync(path.join(schemaDir, 'regen-gadget.module.yaml'), YAML.stringify(RELATION_TARGET), 'utf8');
  writeFileSync(
    path.join(schemaDir, 'regen-widget.module.yaml'),
    YAML.stringify(ownerModule('regen-widget', 'IamRegenWidget', true)),
    'utf8',
  );
  writeFileSync(
    path.join(schemaDir, 'regen-plain-widget.module.yaml'),
    YAML.stringify(ownerModule('regen-plain-widget', 'IamRegenPlainWidget', false)),
    'utf8',
  );

  const previousCwd = process.cwd();
  process.chdir(root);
  try {
    return run({
      plainSchema: loadSchema('iam', 'regen-plain-widget', root),
      readOnlySchema: loadSchema('iam', 'regen-widget', root),
    });
  } finally {
    process.chdir(previousCwd);
    rmSync(root, { force: true, recursive: true });
  }
}
