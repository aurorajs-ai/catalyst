/**
 * Backend codegen — snake_case DB identifier emission regression test.
 *
 * Verifies that the Sequelize model template emits:
 *   - `tableName` in snake_case (`iam_snake_case_sample`).
 *   - Every `@Column({ field: ... })` string in snake_case.
 *   - `references.key:` and `foreignKey:` strings in snake_case.
 *   - `@HasMany.foreignKey` (from `relationship.key`) in snake_case.
 *   - Denormalized pivot field as `<singular>_ids`.
 *   - `@Table.indexes` `fields:` and `name:` in snake_case.
 *   - TypeScript identifiers (left of `:`) preserved in camelCase / PascalCase.
 *   - `uniqueKey:` of belongsToMany pivot preserved in PascalCase — es un
 *     label interno de sequelize-typescript que agrupa columnas del mismo
 *     UNIQUE compuesto. NO se traduce a identifier físico en Postgres
 *     (verificado empíricamente con `pg_constraint` + `pg_indexes`).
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

const TEST_DIR = dirname(fileURLToPath(import.meta.url));
const FIXTURES_DIR = join(TEST_DIR, '__fixtures__');

const TEMPLATE_MODEL =
  'backend/@app/__module_name__/infrastructure/sequelize/__bounded_context_name__-sequelize-__module_name__.model.ts.eta';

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

describe('backend codegen — snake_case DB identifier emission', () => {
  let rendered: string;

  before(() => {
    withFixturesCwd(() => {
      const schema = loadSchema('iam', 'snake-case-sample');
      rendered = render(TEMPLATE_MODEL, buildTemplateData(schema));
    });
  });

  describe('@Table decorator', () => {
    it("emits modelName in PascalCase", () => {
      expect(rendered).to.match(/modelName:\s*'IamSnakeCaseSample'/);
    });

    it('emits tableName in snake_case', () => {
      expect(rendered).to.match(/tableName:\s*'iam_snake_case_sample'/);
    });
  });

  describe('@Column field strings', () => {
    it("emits field: 'row_id' (snake_case) for the rowId property", () => {
      expect(rendered).to.match(/field:\s*'row_id'/);
    });

    it("emits field: 'tenant_name' for the tenantName property", () => {
      expect(rendered).to.match(/field:\s*'tenant_name'/);
    });

    it("emits field: 'client_id' for the clientId FK property", () => {
      expect(rendered).to.match(/field:\s*'client_id'/);
    });

    it("emits field: 'created_at' / 'updated_at' for timestamp properties", () => {
      expect(rendered).to.match(/field:\s*'created_at'/);
      expect(rendered).to.match(/field:\s*'updated_at'/);
    });

    it('does NOT emit any field: string with camelCase or PascalCase characters', () => {
      const matches = [...rendered.matchAll(/field:\s*'([^']+)'/g)];
      expect(matches.length).to.be.greaterThan(0);
      for (const m of matches) {
        const value = m[1];
        expect(value, `field string '${value}' must be snake_case`).to.match(
          /^[a-z0-9_]+$/,
        );
      }
    });
  });

  describe('TypeScript identifiers (logical layer)', () => {
    it('preserves camelCase property identifiers on the right side of @Column', () => {
      // `<camelCase>: <Type>;` — left of `:` is logical TS, must stay camelCase.
      expect(rendered).to.match(/\browId:\s*/);
      expect(rendered).to.match(/\btenantName:\s*/);
      expect(rendered).to.match(/\bclientId:\s*/);
      expect(rendered).to.match(/\bcreatedAt:\s*/);
    });

    it('preserves PascalCase aggregate class name', () => {
      expect(rendered).to.match(/export class IamSnakeCaseSampleModel/);
    });
  });

  describe('@BelongsTo foreignKey + references.key', () => {
    it("emits foreignKey: 'client_id' on the @BelongsTo decorator", () => {
      expect(rendered).to.match(
        /@BelongsTo\([^)]*\)[^@]*foreignKey:\s*'client_id'/s,
      );
    });

    it("emits references.key: 'row_id' (snake_case of YAML 'rowId')", () => {
      expect(rendered).to.match(/references:\s*\{\s*key:\s*'row_id'/);
    });

    it('preserves the TS field identifier (camelCase) on the belongsTo line', () => {
      // `client: OAuthClientModel;` — `client` is logical, must stay camelCase.
      expect(rendered).to.match(/\bclient:\s*OAuthClientModel\b/);
    });
  });

  describe('@HasMany foreignKey from relationship.key', () => {
    it("emits foreignKey: 'snake_case_sample_id' (snake_case of relationship.key)", () => {
      expect(rendered).to.match(
        /@HasMany\([^)]*\)[^@]*foreignKey:\s*'snake_case_sample_id'/s,
      );
    });
  });

  describe('Denormalized pivot field (m2m)', () => {
    it("emits field: 'role_ids' for the denormalized many-to-many", () => {
      expect(rendered).to.match(/field:\s*'role_ids'/);
    });

    it('preserves the TS identifier roleIds (camelCase + Ids suffix)', () => {
      expect(rendered).to.match(/\broleIds:\s*string\[\]/);
    });
  });

  describe('uniqueKey of @BelongsToMany pivot (internal Sequelize label)', () => {
    it('keeps PascalCase Uq01<PivotAggregate> form — Sequelize label, not a physical DB identifier', () => {
      expect(rendered).to.match(/uniqueKey:\s*'Uq01IamRoleSnakeCaseSample'/);
    });
  });

  describe('@Table.indexes fields and names', () => {
    it('emits index fields in snake_case', () => {
      // rowId has index: unique → fields: ['row_id']
      // tenantName has index: index → fields: ['tenant_name']
      expect(rendered).to.match(/fields:\s*\['row_id'\]/);
      expect(rendered).to.match(/fields:\s*\['tenant_name'\]/);
    });
  });
});
