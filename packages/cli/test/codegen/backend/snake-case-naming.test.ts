/**
 * Backend codegen — snake_case DB identifier emission regression test.
 *
 * Migrated (retarget-cli-codegen-to-drizzle §5) from the Sequelize model
 * template to its successor, the `pgTable` schema template. Verifies that
 * the schema template emits:
 *   - `pgTable(...)` with the table name in snake_case (`iam_snake_case_sample`).
 *   - Every column builder's first-arg field-name string in snake_case.
 *   - `.references(() => <target>.<key>)` reference-key accessor (camelCase
 *     JS property access — a DB identifier ONLY when it resolves to a
 *     column's own snake_case name, which happens inside the TARGET table's
 *     own definition, not here).
 *   - `.array()` denormalized pivot column as `<singular>_ids` (DB) /
 *     `<singular>Ids` (TS).
 *   - `index()`/`uniqueIndex()` names in snake_case AND qualified with the
 *     table name (fix/qualified-index-names: unqualified defaults collided
 *     cross-table in the same Postgres schema namespace), `.on(table.<camelField>)`
 *     accessors in camelCase.
 *   - TypeScript identifiers (left of `:`) preserved in camelCase.
 *
 * Sequelize-only concepts with no Drizzle equivalent (`modelName`, the
 * `@BelongsToMany` `uniqueKey` label, the `@Table.indexes` `fields:` array
 * shape) are dropped rather than translated — see design.md D1/D4.
 */

import { expect } from 'chai';
import { dirname, join } from 'node:path';
import { fileURLToPath } from 'node:url';

import type { ModuleDefinitionSchema } from '../../../src/generator/domain/model.js';

import {
  GENDER,
  PROPERTY_TYPE,
  RELATIONSHIP_TYPE,
} from '../../../src/generator/domain/config.js';
import { hasI18nProperties } from '../../../src/generator/domain/property-filters.js';
import { loadSchema } from '../../../src/generator/domain/schema-loader.js';
import { WidgetType } from '../../../src/generator/domain/widget-type.js';
import { render } from '../../../src/generator/engine/template-engine.js';
import { assertNoSequelizeTokens } from './__helpers__/no-sequelize-tokens.js';

const TEST_DIR = dirname(fileURLToPath(import.meta.url));
const FIXTURES_DIR = join(TEST_DIR, '__fixtures__');

const TEMPLATE_SCHEMA =
  'backend/@app/__module_name__/infrastructure/drizzle/__bounded_context_name__-drizzle-__module_name__.schema.ts.eta';

function buildTemplateData(schema: ModuleDefinitionSchema): Record<string, unknown> {
  return {
    gender: GENDER,
    genderKey: schema.front?.gender === GENDER.FEMININE ? 'F' : 'M',
    isI18n: hasI18nProperties(schema.aggregateProperties),
    propertyType: PROPERTY_TYPE,
    relationshipType: RELATIONSHIP_TYPE,
    schema,
    widgetType: WidgetType,
  };
}

function withFixturesCwd<T>(fn: () => T): T {
  const previous = process.cwd();
  process.chdir(FIXTURES_DIR);
  try {
    return fn();
  } finally {
    process.chdir(previous);
  }
}

describe('backend codegen — snake_case DB identifier emission (pgTable schema template)', () => {
  let rendered: string;

  before(() => {
    withFixturesCwd(() => {
      const schema = loadSchema('iam', 'snake-case-sample');
      rendered = render(TEMPLATE_SCHEMA, buildTemplateData(schema));
    });
  });

  it('emits no Sequelize tokens', () => {
    expect(() => assertNoSequelizeTokens(rendered)).to.not.throw();
  });

  describe('pgTable declaration', () => {
    it('emits the table symbol in camelCase + "Table" and the DB name in snake_case', () => {
      expect(rendered).to.match(/export const iamSnakeCaseSampleTable = pgTable\(\s*'iam_snake_case_sample'/);
    });
  });

  describe('column field strings (first arg to the column builder)', () => {
    it("emits 'row_id' (snake_case) for the rowId property", () => {
      expect(rendered).to.match(/bigint\('row_id'/);
    });

    it('emits .generatedByDefaultAsIdentity() before .notNull() for the autoIncrement rowId property', () => {
      expect(rendered).to.match(
        /rowId: bigint\('row_id', \{ mode: 'number' \}\)\.generatedByDefaultAsIdentity\(\)\.notNull\(\)/,
      );
    });

    it("emits 'tenant_name' for the tenantName property", () => {
      expect(rendered).to.match(/varchar\('tenant_name'/);
    });

    it("emits 'client_id' for the clientId FK property", () => {
      expect(rendered).to.match(/uuid\('client_id'/);
    });

    it("emits 'created_at' / 'updated_at' for timestamp properties", () => {
      expect(rendered).to.match(/bigint\('created_at'/);
      expect(rendered).to.match(/bigint\('updated_at'/);
    });

    it('does NOT emit any column field-name string with camelCase or PascalCase characters', () => {
      const columnBuilders = [
        'uuid', 'varchar', 'char', 'text', 'integer', 'bigint', 'smallint',
        'numeric', 'real', 'boolean', 'timestamp', 'json', 'jsonb', 'bytea',
      ].join('|');
      const pattern = new RegExp(`\\b(?:${columnBuilders})\\('([^']+)'`, 'g');
      const matches = [...rendered.matchAll(pattern)];
      expect(matches.length).to.be.greaterThan(0);
      for (const m of matches) {
        const value = m[1];
        expect(value, `field string '${value}' must be snake_case`).to.match(/^[a-z0-9_]+$/);
      }
    });
  });

  describe('TypeScript identifiers (logical layer, left of ":")', () => {
    it('preserves camelCase property identifiers', () => {
      expect(rendered).to.match(/\browId:\s*/);
      expect(rendered).to.match(/\btenantName:\s*/);
      expect(rendered).to.match(/\bclientId:\s*/);
      expect(rendered).to.match(/\bcreatedAt:\s*/);
    });
  });

  describe('FK .references(() => target.key)', () => {
    it("references the custom key 'rowId' (camelCase JS accessor) declared on the relationship", () => {
      expect(rendered).to.match(/\.references\(\(\) => oAuthClientTable\.rowId\)/);
    });
  });

  describe('Denormalized pivot column (m2m)', () => {
    it("emits 'role_ids' (snake_case) as the array column's DB field name", () => {
      expect(rendered).to.match(/uuid\('role_ids'\)\.array\(\)/);
    });

    it('preserves the TS identifier roleIds (camelCase + Ids suffix)', () => {
      expect(rendered).to.match(/\broleIds:\s*uuid\('role_ids'\)\.array\(\)/);
    });
  });

  describe('index()/uniqueIndex() names and accessors', () => {
    it('emits a table-qualified snake_case index name and a camelCase .on(table.<field>) accessor for the unique rowId index', () => {
      expect(rendered).to.match(/uniqueIndex\('iam_snake_case_sample_row_id'\)\.on\(table\.rowId\)/);
    });

    it('emits a table-qualified snake_case index name and a camelCase .on(table.<field>) accessor for the plain tenantName index', () => {
      expect(rendered).to.match(/index\('iam_snake_case_sample_tenant_name'\)\.on\(table\.tenantName\)/);
    });
  });
});
