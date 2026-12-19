/**
 * Backend codegen — Drizzle repository template (successor of the Sequelize
 * repository template — tasks.md §6, design.md D2).
 *
 * Renders `infrastructure/drizzle/*.repository.ts.eta` against the
 * `iam/drizzle-showcase` fixture (many-to-many with pivot) and asserts:
 *   - extends `DrizzleCatalystRepository`, named `<Bc>Drizzle<Mod>Repository`
 *   - constructor injects `DRIZZLE_CONNECTION` + `DrizzleCriteria` +
 *     (no `@InjectModel`; `AuditingWriter` only for an audited module)
 *   - m2m persistence is explicit pivot-table writes (create inserts, update
 *     diffs added/removed) on the threaded connection/transaction
 *   - no Sequelize tokens (`@InjectModel`, `.$add(`, `.$set(`, `SequelizeCatalystRepository`)
 */

import { expect } from 'chai';
import { dirname, join } from 'node:path';
import { fileURLToPath } from 'node:url';

import type { ModuleDefinitionSchema } from '../../../src/generator/domain/model.ts';

import {
  GENDER,
  PROPERTY_TYPE,
  RELATIONSHIP_TYPE,
} from '../../../src/generator/domain/config.ts';
import { hasI18nProperties } from '../../../src/generator/domain/property-filters.ts';
import { loadSchema } from '../../../src/generator/domain/schema-loader.ts';
import { WidgetType } from '../../../src/generator/domain/widget-type.ts';
import { render } from '../../../src/generator/engine/template-engine.ts';
import { assertNoSequelizeTokens } from './__helpers__/no-sequelize-tokens.ts';

const TEST_DIR = dirname(fileURLToPath(import.meta.url));
const FIXTURES_DIR = join(TEST_DIR, '__fixtures__');

const TEMPLATE_REPOSITORY =
  'backend/@app/__module_name__/infrastructure/drizzle/__bounded_context_name__-drizzle-__module_name__.repository.ts.eta';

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

describe('backend codegen — Drizzle repository template (drizzle-showcase fixture)', () => {
  let rendered: string;

  before(() => {
    withFixturesCwd(() => {
      const schema = loadSchema('iam', 'drizzle-showcase');
      rendered = render(TEMPLATE_REPOSITORY, buildTemplateData(schema));
    });
  });

  it('emits no Sequelize tokens', () => {
    expect(() => assertNoSequelizeTokens(rendered)).to.not.throw();
  });

  it('does not reference @nestjs/sequelize or @InjectModel', () => {
    expect(rendered).to.not.contain('@nestjs/sequelize');
    expect(rendered).to.not.contain('@InjectModel');
  });

  it('is named <Bc>Drizzle<Mod>Repository and extends DrizzleCatalystRepository', () => {
    expect(rendered).to.match(
      /export class IamDrizzleDrizzleShowcaseRepository extends DrizzleCatalystRepository</,
    );
  });

  it('imports DrizzleCatalystRepository + DrizzleCriteria + DRIZZLE_CONNECTION from the core-back package', () => {
    expect(rendered).to.match(
      /import\s*\{[^}]*DrizzleCatalystRepository[^}]*\}\s*from\s*'@aurorajs\.dev\/core-back'/,
    );
    expect(rendered).to.contain('DRIZZLE_CONNECTION');
    expect(rendered).to.contain('DrizzleCriteria');
  });

  it('injects the drizzle connection and criteria in the constructor, and no audit writer', () => {
    expect(rendered).to.match(/@Inject\(DRIZZLE_CONNECTION\)/);
    expect(rendered).to.contain('public readonly criteria: DrizzleCriteria');
    expect(rendered).to.not.contain('AuditingRunner');
    expect(rendered).to.not.contain('AuditingWriter');
  });

  it('sets this.table / this.queryKey / this.aggregateName in the constructor body', () => {
    expect(rendered).to.contain('this.table = iamDrizzleShowcaseTable');
    expect(rendered).to.contain("this.aggregateName = 'IamDrizzleShowcase'");
    expect(rendered).to.match(/this\.queryKey = '\w+'/);
  });

  describe('many-to-many pivot writes (successor of model.$add/model.$set)', () => {
    it('createdAggregateHook inserts pivot rows on the threaded connection', () => {
      expect(rendered).to.match(/async createdAggregateHook\(/);
      expect(rendered).to.match(/this\.getConnection\(createOptions\)/);
      expect(rendered).to.match(/\.insert\(iamRoleDrizzleShowcaseTable\)/);
      expect(rendered).to.match(/\.values\(/);
    });

    it('updatedByIdAggregateHook diffs added/removed pivot rows', () => {
      expect(rendered).to.match(/async updatedByIdAggregateHook\(/);
      expect(rendered).to.match(/\.insert\(iamRoleDrizzleShowcaseTable\)/);
      expect(rendered).to.match(/\.delete\(iamRoleDrizzleShowcaseTable\)/);
    });

    it('does not use Sequelize instance-level $add/$set APIs', () => {
      expect(rendered).to.not.match(/\.\$add\(/);
      expect(rendered).to.not.match(/\.\$set\(/);
    });

    // The pivot module's barrel also exports its handlers, which may depend on this module's
    // barrel: importing the table through it closes a cycle that leaves a service undefined at
    // injection time (measured on iam/permission <-> iam/permission-role). The schema file is a
    // pure table definition and closes none.
    it('imports the pivot table from its schema file, not from the pivot module barrel', () => {
      expect(rendered).to.match(
        /import\s*\{[^}]*iamRoleDrizzleShowcaseTable[^}]*\}\s*from\s*'@app\/iam\/role-drizzle-showcase\/infrastructure\/drizzle\/iam-drizzle-role-drizzle-showcase\.schema\.js'/,
      );
      expect(rendered).to.not.include("from '@app/iam/role-drizzle-showcase/index.js'");
    });

    it('defines createdAggregateHook and updatedByIdAggregateHook exactly once each (fixture has 2 m2m properties: roles, permissions)', () => {
      const createdHookMatches = rendered.match(/async createdAggregateHook\(/g);
      const updatedHookMatches = rendered.match(/async updatedByIdAggregateHook\(/g);

      expect(createdHookMatches, 'createdAggregateHook should be defined exactly once').to.have.lengthOf(1);
      expect(updatedHookMatches, 'updatedByIdAggregateHook should be defined exactly once').to.have.lengthOf(1);
    });

    it('handles pivot writes for every m2m property inside the single hook body', () => {
      expect(rendered).to.match(/\.insert\(iamRoleDrizzleShowcaseTable\)/);
      expect(rendered).to.match(/\.insert\(iamPermissionDrizzleShowcaseTable\)/);
      expect(rendered).to.match(/\.delete\(iamRoleDrizzleShowcaseTable\)/);
      expect(rendered).to.match(/\.delete\(iamPermissionDrizzleShowcaseTable\)/);
    });
  });
});
