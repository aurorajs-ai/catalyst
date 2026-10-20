/**
 * Backend codegen — pgTable schema template (successor of the Sequelize
 * model template — tasks.md §5.1/5.2, design.md D1/D4).
 *
 * Renders `infrastructure/drizzle/*.schema.ts.eta` against the
 * `iam/drizzle-showcase` fixture (tasks.md §1.1 — exercises many-to-one,
 * one-to-many, many-to-many-with-pivot, unique+plain indexes, enum, array,
 * jsonb) and asserts the emitted `pgTable` shape.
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

describe('backend codegen — pgTable schema template (drizzle-showcase fixture)', () => {
  let rendered: string;

  before(() => {
    withFixturesCwd(() => {
      const schema = loadSchema('iam', 'drizzle-showcase');
      rendered = render(TEMPLATE_SCHEMA, buildTemplateData(schema));
    });
  });

  it('emits no Sequelize tokens at all', () => {
    expect(() => assertNoSequelizeTokens(rendered)).to.not.throw();
  });

  it('imports pgTable + the column builders it uses from drizzle-orm/pg-core', () => {
    expect(rendered).to.match(/from 'drizzle-orm\/pg-core'/);
    expect(rendered).to.match(/\bpgTable\b/);
  });

  it('declares the table with the snake_case <bc>_<module> name and camelCase symbol', () => {
    expect(rendered).to.match(/export const iamDrizzleShowcaseTable = pgTable\(\s*'iam_drizzle_showcase'/);
  });

  it('emits the id column as the single primary key (column-level .primaryKey())', () => {
    expect(rendered).to.contain("id: uuid('id').primaryKey()");
  });

  it('emits a not-null varchar column with length for code, with a unique index qualified by table name', () => {
    expect(rendered).to.contain("code: varchar('code', { length: 64 }).notNull()");
    expect(rendered).to.contain("uniqueIndex('iam_drizzle_showcase_code').on(table.code)");
  });

  it('emits the enum column as varchar, with a plain index qualified by table name', () => {
    expect(rendered).to.contain("status: varchar('status').notNull()");
    expect(rendered).to.contain("index('iam_drizzle_showcase_status').on(table.status)");
  });

  it('emits the array column via .array() (varchar elements carry the 255 fallback)', () => {
    expect(rendered).to.contain("tags: varchar('tags', { length: 255 }).array()");
  });

  it('emits the jsonb column', () => {
    expect(rendered).to.contain("settings: jsonb('settings')");
  });

  it('emits the many-to-one FK column with .notNull().references(...) and imports the target table', () => {
    expect(rendered).to.contain(
      "clientId: uuid('client_id').notNull().references(() => oAuthClientTable.id)",
    );
    // Deep import to the target's leaf schema file, NOT the module barrel:
    // drizzle-kit's parser follows imports from the schema glob, and a barrel
    // drags the whole module graph (domain/application, possibly cyclic) into it.
    expect(rendered).to.match(
      /import\s*\{[^}]*oAuthClientTable[^}]*\}\s*from\s*'@app\/o-auth\/client\/infrastructure\/drizzle\/o-auth-drizzle-client\.schema\.js'/,
    );
    // Tolerates an /index.js suffix too — the guard is against the BARREL
    // (bare module path OR its explicit ESM barrel form), not just one spelling.
    expect(rendered).to.not.match(/from\s*'@app\/o-auth\/client(?:\/index\.js)?'/);
  });

  it('does NOT emit a column for the one-to-many relation-only property (no physical FK on this side)', () => {
    expect(rendered).to.not.match(/applications:\s*(uuid|varchar|text|integer)/);
  });

  describe('self-referential many-to-one FK (parentId -> the table\'s own row)', () => {
    it('still emits .references() via a lazy AnyPgColumn callback pointing at its own table const', () => {
      expect(rendered).to.contain(
        "parentId: uuid('parent_id').references((): AnyPgColumn => iamDrizzleShowcaseTable.id)",
      );
    });

    it('imports the AnyPgColumn type from drizzle-orm/pg-core (no self-import of its own table)', () => {
      expect(rendered).to.match(/import\s*\{[^}]*\bAnyPgColumn\b[^}]*\}\s*from\s*'drizzle-orm\/pg-core'/);
      // The table isn't imported from anywhere — it's declared in this very file.
      // Tolerates an /index.js suffix too — same reasoning as the o-auth/client guard above.
      expect(rendered).to.not.match(
        /import\s*\{[^}]*iamDrizzleShowcaseTable[^}]*\}\s*from\s*'@app\/iam\/drizzle-showcase(?:\/index\.js)?'/,
      );
    });
  });

  it('emits the denormalized many-to-many roleIds column as a uuid array', () => {
    expect(rendered).to.contain("roleIds: uuid('role_ids').array()");
  });

  it('emits timestamp columns as bigint with mode: number', () => {
    expect(rendered).to.contain("createdAt: bigint('created_at', { mode: 'number' })");
    expect(rendered).to.contain("updatedAt: bigint('updated_at', { mode: 'number' })");
  });

  it('emits the table-level index callback (table) => [ ... ]', () => {
    expect(rendered).to.match(/\},\s*\(table\)\s*=>\s*\[/);
  });

  describe('composite primary key (pivot module)', () => {
    let pivotRendered: string;

    before(() => {
      withFixturesCwd(() => {
        const showcase = loadSchema('iam', 'drizzle-showcase');
        const rolesProp = showcase.aggregateProperties.find((p) => p.name === 'roles');
        const pivotSchema: ModuleDefinitionSchema = {
          aggregateName: rolesProp!.relationship!.pivot!.aggregateName,
          aggregateProperties: rolesProp!.relationship!.pivot!.aggregateProperties,
          boundedContextName: rolesProp!.relationship!.pivot!.boundedContextName,
          hasAuditing: false,
          hasOAuth: false,
          hasTenant: false,
          moduleName: rolesProp!.relationship!.pivot!.moduleName,
          moduleNames: rolesProp!.relationship!.pivot!.moduleNames,
        };
        pivotRendered = render(TEMPLATE_SCHEMA, buildTemplateData(pivotSchema));
      });
    });

    it('emits no Sequelize tokens', () => {
      expect(() => assertNoSequelizeTokens(pivotRendered)).to.not.throw();
    });

    it('does NOT emit column-level .primaryKey() on either FK column (composite key)', () => {
      expect(pivotRendered).to.not.match(/roleId:.*\.primaryKey\(\)/);
      expect(pivotRendered).to.not.match(/drizzleShowcaseId:.*\.primaryKey\(\)/);
    });

    it('emits a table-level primaryKey({ columns: [...] }) over both FK columns', () => {
      expect(pivotRendered).to.match(
        /primaryKey\(\{\s*columns:\s*\[\s*table\.roleId,\s*table\.drizzleShowcaseId\s*\]\s*\}\)/,
      );
    });

    it('imports primaryKey from drizzle-orm/pg-core', () => {
      expect(pivotRendered).to.match(/import\s*\{[^}]*\bprimaryKey\b[^}]*\}\s*from\s*'drizzle-orm\/pg-core'/);
    });
  });

  describe('referential actions (onDelete / onUpdate)', () => {
    let actionsRendered: string;
    let actionsPivotRendered: string;

    before(() => {
      withFixturesCwd(() => {
        const sample = loadSchema('iam', 'referential-actions-sample');
        actionsRendered = render(TEMPLATE_SCHEMA, buildTemplateData(sample));
        const tagsProp = sample.aggregateProperties.find((p) => p.name === 'tags');
        const pivot = tagsProp!.relationship!.pivot!;
        actionsPivotRendered = render(
          TEMPLATE_SCHEMA,
          buildTemplateData({
            aggregateName: pivot.aggregateName,
            aggregateProperties: pivot.aggregateProperties,
            boundedContextName: pivot.boundedContextName,
            hasAuditing: false,
            hasOAuth: false,
            hasTenant: false,
            moduleName: pivot.moduleName,
            moduleNames: pivot.moduleNames,
          }),
        );
      });
    });

    it('maps both declared actions to Drizzle spelling, onDelete first', () => {
      expect(rendered).to.not.contain('onDelete');
      expect(actionsRendered).to.contain(
        "clientId: uuid('client_id').notNull().references(() => oAuthClientTable.id, { onDelete: 'cascade', onUpdate: 'no action' })",
      );
    });

    it('emits only the declared key', () => {
      expect(actionsRendered).to.contain(
        "applicationId: uuid('application_id').references(() => iamApplicationTable.id, { onDelete: 'set null' })",
      );
    });

    it('applies the actions to the self-reference branch', () => {
      expect(actionsRendered).to.contain(
        "parentId: uuid('parent_id').references((): AnyPgColumn => iamReferentialActionsSampleTable.id, { onDelete: 'set null' })",
      );
    });

    it('emits nothing for avoidConstraint: true even when an action is declared', () => {
      expect(actionsRendered).to.contain("legacyId: uuid('legacy_id'),");
      expect(actionsRendered).to.not.match(/legacyId:.*references/);
    });

    it('emits the actions on the pivot FK columns and keeps the composite primaryKey', () => {
      expect(actionsPivotRendered).to.contain(
        "tagId: uuid('tag_id').notNull().references(() => iamTagTable.id, { onDelete: 'cascade', onUpdate: 'cascade' })",
      );
      expect(actionsPivotRendered).to.contain(
        "referentialActionsSampleId: uuid('referential_actions_sample_id').notNull().references(() => iamReferentialActionsSampleTable.id, { onDelete: 'cascade', onUpdate: 'cascade' })",
      );
      expect(actionsPivotRendered).to.match(
        /primaryKey\(\{\s*columns:\s*\[\s*table\.tagId,\s*table\.referentialActionsSampleId\s*\]\s*\}\)/,
      );
    });

    it('throws naming the property and the five values for an unknown action', () => {
      const schema = {
        aggregateName: 'IamBadAction',
        aggregateProperties: [
          { name: 'id', nullable: false, primaryKey: true, type: PROPERTY_TYPE.ID },
          {
            name: 'clientId',
            nullable: false,
            relationship: {
              aggregateName: 'OAuthClient',
              avoidConstraint: false,
              field: 'client',
              key: 'id',
              modulePath: 'o-auth/client',
              onDelete: 'delete',
              type: RELATIONSHIP_TYPE.MANY_TO_ONE,
            },
            type: PROPERTY_TYPE.ID,
          },
        ],
        boundedContextName: 'iam',
        hasAuditing: false,
        hasOAuth: false,
        hasTenant: false,
        moduleName: 'bad-action',
        moduleNames: 'bad-actions',
      } as unknown as ModuleDefinitionSchema;

      expect(() => render(TEMPLATE_SCHEMA, buildTemplateData(schema))).to.throw(
        /clientId.*cascade.*no-action.*restrict.*set-default.*set-null/s,
      );
    });
  });

  describe('autoIncrement identity column (single-column primary key + autoIncrement)', () => {
    let identityRendered: string;

    before(() => {
      withFixturesCwd(() => {
        const identitySchema: ModuleDefinitionSchema = {
          aggregateName: 'IamIdentitySample',
          aggregateProperties: [
            {
              autoIncrement: true,
              name: 'id',
              nullable: false,
              primaryKey: true,
              type: PROPERTY_TYPE.BIGINT,
            },
            {
              maxLength: 64,
              name: 'name',
              nullable: false,
              type: PROPERTY_TYPE.VARCHAR,
            },
          ],
          boundedContextName: 'iam',
          hasAuditing: false,
          hasOAuth: false,
          hasTenant: false,
          moduleName: 'identity-sample',
          moduleNames: 'identity-samples',
        };
        identityRendered = render(TEMPLATE_SCHEMA, buildTemplateData(identitySchema));
      });
    });

    it('emits .generatedByDefaultAsIdentity() BEFORE the column-level .primaryKey()', () => {
      expect(identityRendered).to.contain(
        "id: bigint('id', { mode: 'number' }).generatedByDefaultAsIdentity().primaryKey()",
      );
    });

    it('does NOT emit .generatedByDefaultAsIdentity() for a non-autoIncrement column', () => {
      expect(identityRendered).to.match(/name: varchar\('name', \{ length: 64 \}\)\.notNull\(\)/);
      expect(identityRendered).to.not.match(/name:.*generatedByDefaultAsIdentity/);
    });
  });
});
