/**
 * Compile-check (typecheck) tests for the `i18nStrategy: table` codegen
 * pipeline — judgment-day follow-up (add-i18n-table-codegen change).
 *
 * The existing `i18n-table-*.test.ts` suites only assert the RENDERED STRING
 * of a template. Both judgment-day reviewers instead compiled the emitted
 * TypeScript with `tsc --strict` and found real type errors the string
 * assertions could not catch:
 *
 * 1. CRITICAL (TS2322) — the read services' `flattenI18n` destructures
 *    `<i18nRelationLabel>?.[0] ?? {}`, which types every i18n field as
 *    `T | undefined` even when the aggregate declares it non-null
 *    (`name: string`).
 * 2. CRITICAL (TS2339 / TS2353) — the create/update/delete-by-id services
 *    read `.translatedLocales` off a `CommonCountry`-typed row and write
 *    `{ translatedLocales: [...] }` into `CommonCreateCountryInput` /
 *    `CommonUpdateCountryByIdInput` — none of those `@api/graphql` types
 *    declare the field (design.md D6: write-only, server-side).
 * 3. CRITICAL — the create/update HANDLERS re-fetch via `findByIdService`
 *    with an empty/untouched constraint, never re-adding the i18n join, so
 *    the just-written companion row never comes back on the response.
 *
 * This file typechecks the rendered `table`-strategy output for the `country`
 * fixture (spec.md's scenario) using `test/helpers/typecheck-rendered.ts`,
 * plus non-regression compile-checks for `embedded` (`IamRole`) and
 * no-i18n (`IamTag`) fixtures.
 */

import { expect } from 'chai';

import type { ModuleDefinitionSchema } from '../../../src/generator/domain/model.js';

import {
  GENDER,
  PROPERTY_TYPE,
  RELATIONSHIP_TYPE,
} from '../../../src/generator/domain/config.js';
import { hasI18nProperties } from '../../../src/generator/domain/property-filters.js';
import { WidgetType } from '../../../src/generator/domain/widget-type.js';
import {
  getTemplatesDir,
  render,
} from '../../../src/generator/engine/template-engine.js';
import {
  formatDiagnostics,
  typecheckRendered,
} from '../../helpers/typecheck-rendered.js';
import { buildRealisticCountrySchema } from './__fixtures__/i18n-country-realistic.fixture.js';

const TEMPLATES_DIR = getTemplatesDir();
const APP = `${TEMPLATES_DIR}/backend/@app/__module_name__`;

const T = {
  createHandler: `${APP}/application/create/__bounded_context_name__-create-__module_name__.handler.ts.eta`,
  createManyHandler: `${APP}/application/create/__bounded_context_name__-create-__module_names__.handler.ts.eta`,
  createManyService: `${APP}/application/create/__bounded_context_name__-create-__module_names__.service.ts.eta`,
  createService: `${APP}/application/create/__bounded_context_name__-create-__module_name__.service.ts.eta`,
  deleteByIdService: `${APP}/application/delete/__bounded_context_name__-delete-__module_name__-by-id.service.ts.eta`,
  deleteManyService: `${APP}/application/delete/__bounded_context_name__-delete-__module_names__.service.ts.eta`,
  findByIdService: `${APP}/application/find/__bounded_context_name__-find-__module_name__-by-id.service.ts.eta`,
  findService: `${APP}/application/find/__bounded_context_name__-find-__module_name__.service.ts.eta`,
  getService: `${APP}/application/get/__bounded_context_name__-get-__module_names__.service.ts.eta`,
  paginateService: `${APP}/application/paginate/__bounded_context_name__-paginate-__module_names__.service.ts.eta`,
  updateHandler: `${APP}/application/update/__bounded_context_name__-update-__module_name__-by-id.handler.ts.eta`,
  updateService: `${APP}/application/update/__bounded_context_name__-update-__module_name__-by-id.service.ts.eta`,
};

function buildTemplateData(
  schema: ModuleDefinitionSchema,
): Record<string, unknown> {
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

/** table strategy, i18n fields name/slug — the spec.md scenario fixture. */
const TABLE_SCHEMA: ModuleDefinitionSchema = {
  aggregateName: 'CommonCountry',
  aggregateProperties: [
    { name: 'id', nullable: false, primaryKey: true, type: 'id' },
    {
      isI18n: true,
      maxLength: 128,
      name: 'name',
      nullable: false,
      type: 'varchar',
    },
    {
      isI18n: true,
      maxLength: 160,
      name: 'slug',
      nullable: true,
      type: 'varchar',
    },
    { maxLength: 2, name: 'iso3166Alpha2', nullable: false, type: 'varchar' },
  ],
  boundedContextName: 'common',
  hasAuditing: false,
  hasOAuth: false,
  hasTenant: false,
  i18nStrategy: 'table',
  moduleName: 'country',
  moduleNames: 'countries',
};

/**
 * table strategy + hasCustomFields + hasTenant — the exact combination finding 9 (T-163 round 3)
 * flagged: `needsCreateProbeTenantConstraint` (hasCustomFields && isI18nTable && hasTenant) makes
 * the create handler emit a `constraint?: QueryStatement` method parameter AND (separately, in
 * the isI18nTable branch) a `const constraint = await this.coreAddI18nConstraintService.add(...)`
 * — a TS2451 block-scoped redeclaration no other fixture in this file exercises, since none
 * combines all three flags. This fixture compiles the create handler specifically to catch that
 * regression (and, per finding 10, was RED against the pre-fix template).
 */
const TABLE_CUSTOM_FIELDS_TENANT_SCHEMA: ModuleDefinitionSchema = {
  aggregateName: 'IamCustomFieldsTenantSample',
  aggregateProperties: [
    { name: 'id', nullable: false, primaryKey: true, type: 'id' },
    { maxLength: 64, name: 'code', nullable: false, type: 'varchar' },
    {
      isI18n: true,
      maxLength: 255,
      name: 'label',
      nullable: false,
      type: 'varchar',
    },
    { name: 'tenantId', nullable: false, type: 'id' },
  ],
  boundedContextName: 'iam',
  hasAuditing: false,
  hasCustomFields: true,
  hasOAuth: false,
  hasTenant: true,
  i18nStrategy: 'table',
  moduleName: 'custom-fields-tenant-sample',
  moduleNames: 'custom-fields-tenant-samples',
};

/** embedded strategy — non-regression fixture. */
const EMBEDDED_SCHEMA: ModuleDefinitionSchema = {
  aggregateName: 'IamRole',
  aggregateProperties: [
    { name: 'id', nullable: false, primaryKey: true, type: 'id' },
    {
      isI18n: true,
      maxLength: 255,
      name: 'label',
      nullable: true,
      type: 'varchar',
    },
  ],
  boundedContextName: 'iam',
  hasAuditing: false,
  hasOAuth: false,
  hasTenant: false,
  i18nStrategy: 'embedded',
  moduleName: 'role',
  moduleNames: 'roles',
};

/** no i18n fields at all — non-regression fixture. */
const PLAIN_SCHEMA: ModuleDefinitionSchema = {
  aggregateName: 'IamTag',
  aggregateProperties: [
    { name: 'id', nullable: false, primaryKey: true, type: 'id' },
    { maxLength: 255, name: 'name', nullable: false, type: 'varchar' },
  ],
  boundedContextName: 'iam',
  hasAuditing: false,
  hasOAuth: false,
  hasTenant: false,
  i18nStrategy: 'embedded',
  moduleName: 'tag',
  moduleNames: 'tags',
};

function check(templatePath: string, schema: ModuleDefinitionSchema) {
  const source = render(templatePath, buildTemplateData(schema));

  return typecheckRendered({
    hasI18nProperties: hasI18nProperties(schema.aggregateProperties),
    i18nStrategy: schema.i18nStrategy ?? 'embedded',
    schema,
    source,
  });
}

describe('backend codegen — i18n table-strategy compile-check (judgment-day)', () => {
  // ─────────────────────────────────────────────────────────────────────
  // (1) CRITICAL — read services' flatten (TS2322)
  // ─────────────────────────────────────────────────────────────────────
  describe('(1) read services — flattenI18n typechecks against the non-null contract', () => {
    for (const [label, tpl] of [
      ['find-by-id', T.findByIdService],
      ['find', T.findService],
      ['get', T.getService],
      ['paginate', T.paginateService],
    ] as const) {
      it(`${label} service compiles clean for the table fixture`, () => {
        const diagnostics = check(tpl, TABLE_SCHEMA);
        expect(diagnostics, formatDiagnostics(diagnostics)).to.have.lengthOf(0);
      });
    }

    it('find-by-id service still compiles for the embedded fixture (non-regression)', () => {
      const diagnostics = check(T.findByIdService, EMBEDDED_SCHEMA);
      expect(diagnostics, formatDiagnostics(diagnostics)).to.have.lengthOf(0);
    });

    it('find-by-id service still compiles for the plain fixture (non-regression)', () => {
      const diagnostics = check(T.findByIdService, PLAIN_SCHEMA);
      expect(diagnostics, formatDiagnostics(diagnostics)).to.have.lengthOf(0);
    });
  });

  // ─────────────────────────────────────────────────────────────────────
  // (2) CRITICAL — translated_locales read/write (TS2339 / TS2353)
  // ─────────────────────────────────────────────────────────────────────
  describe('(2) write services — translated_locales r/w typechecks against @api/graphql', () => {
    it('create service compiles clean for the table fixture', () => {
      const diagnostics = check(T.createService, TABLE_SCHEMA);
      expect(diagnostics, formatDiagnostics(diagnostics)).to.have.lengthOf(0);
    });

    it('update-by-id service compiles clean for the table fixture', () => {
      const diagnostics = check(T.updateService, TABLE_SCHEMA);
      expect(diagnostics, formatDiagnostics(diagnostics)).to.have.lengthOf(0);
    });

    it('delete-by-id service compiles clean for the table fixture', () => {
      const diagnostics = check(T.deleteByIdService, TABLE_SCHEMA);
      expect(diagnostics, formatDiagnostics(diagnostics)).to.have.lengthOf(0);
    });

    it('bulk delete service compiles clean for the table fixture', () => {
      const diagnostics = check(T.deleteManyService, TABLE_SCHEMA);
      expect(diagnostics, formatDiagnostics(diagnostics)).to.have.lengthOf(0);
    });

    it('create service still compiles for the embedded fixture (non-regression)', () => {
      const diagnostics = check(T.createService, EMBEDDED_SCHEMA);
      expect(diagnostics, formatDiagnostics(diagnostics)).to.have.lengthOf(0);
    });

    // The minimal TABLE_SCHEMA above ({ id, name, slug, iso3166Alpha2 }) is
    // too thin to exercise a realistic write path: no enum field, no indexed
    // isI18n columns, few properties overall. The realistic `common/country`
    // fixture (enum `mapType`, several indexed base columns, indexed i18n
    // columns) is what actually caught the raw-scalar `where` bug (WhereLeaf
    // shape) — keep compiling it here so a regression can't slip back in
    // behind the minimal fixture's blind spots.
    it('create service compiles clean for the realistic country fixture (enum + many properties)', () => {
      const diagnostics = check(T.createService, buildRealisticCountrySchema());
      expect(diagnostics, formatDiagnostics(diagnostics)).to.have.lengthOf(0);
    });

    it('delete-by-id service compiles clean for the realistic country fixture (enum + many properties)', () => {
      const diagnostics = check(
        T.deleteByIdService,
        buildRealisticCountrySchema(),
      );
      expect(diagnostics, formatDiagnostics(diagnostics)).to.have.lengthOf(0);
    });

    it('create service still compiles for the plain fixture (non-regression)', () => {
      const diagnostics = check(T.createService, PLAIN_SCHEMA);
      expect(diagnostics, formatDiagnostics(diagnostics)).to.have.lengthOf(0);
    });
  });

  // ─────────────────────────────────────────────────────────────────────
  // (2b) batch/plural create — table strategy (backend item 1, i18n-translations-ui)
  // ─────────────────────────────────────────────────────────────────────
  describe('(2b) batch/plural create — table strategy compiles against the real DSL types', () => {
    it('create-many handler compiles clean for the table fixture', () => {
      const diagnostics = check(T.createManyHandler, TABLE_SCHEMA);
      expect(diagnostics, formatDiagnostics(diagnostics)).to.have.lengthOf(0);
    });

    it('create-many service compiles clean for the table fixture', () => {
      const diagnostics = check(T.createManyService, TABLE_SCHEMA);
      expect(diagnostics, formatDiagnostics(diagnostics)).to.have.lengthOf(0);
    });

    it('create-many handler compiles clean for the realistic country fixture (enum + many properties)', () => {
      const diagnostics = check(
        T.createManyHandler,
        buildRealisticCountrySchema(),
      );
      expect(diagnostics, formatDiagnostics(diagnostics)).to.have.lengthOf(0);
    });

    it('create-many service compiles clean for the realistic country fixture (enum + many properties)', () => {
      const diagnostics = check(
        T.createManyService,
        buildRealisticCountrySchema(),
      );
      expect(diagnostics, formatDiagnostics(diagnostics)).to.have.lengthOf(0);
    });

    it('create-many handler still compiles for the embedded fixture (non-regression)', () => {
      const diagnostics = check(T.createManyHandler, EMBEDDED_SCHEMA);
      expect(diagnostics, formatDiagnostics(diagnostics)).to.have.lengthOf(0);
    });

    it('create-many service still compiles for the embedded fixture (non-regression)', () => {
      const diagnostics = check(T.createManyService, EMBEDDED_SCHEMA);
      expect(diagnostics, formatDiagnostics(diagnostics)).to.have.lengthOf(0);
    });

    it('create-many handler still compiles for the plain fixture (non-regression)', () => {
      const diagnostics = check(T.createManyHandler, PLAIN_SCHEMA);
      expect(diagnostics, formatDiagnostics(diagnostics)).to.have.lengthOf(0);
    });

    it('create-many service still compiles for the plain fixture (non-regression)', () => {
      const diagnostics = check(T.createManyService, PLAIN_SCHEMA);
      expect(diagnostics, formatDiagnostics(diagnostics)).to.have.lengthOf(0);
    });
  });

  // ─────────────────────────────────────────────────────────────────────
  // (3) CRITICAL — create/update handlers re-add the i18n join on read-back
  // ─────────────────────────────────────────────────────────────────────
  describe('(3) create/update handlers — read-back carries the i18n join', () => {
    it('create handler compiles clean for the table fixture', () => {
      const diagnostics = check(T.createHandler, TABLE_SCHEMA);
      expect(diagnostics, formatDiagnostics(diagnostics)).to.have.lengthOf(0);
    });

    it('update-by-id handler compiles clean for the table fixture', () => {
      const diagnostics = check(T.updateHandler, TABLE_SCHEMA);
      expect(diagnostics, formatDiagnostics(diagnostics)).to.have.lengthOf(0);
    });

    it('create handler CALLS coreAddI18nConstraintService.add({}, relationLabel, lang.iso6392) and threads it into the read-back', () => {
      const source = render(T.createHandler, buildTemplateData(TABLE_SCHEMA));
      // assert the ACTUAL .add(...) CALL with its args, not just the injected
      // dependency — a mere constructor injection must NOT satisfy this guard
      expect(source).to.match(
        /this\.coreAddI18nConstraintService\.add\(\s*\{\},\s*'countryI18n',\s*lang\.iso6392\s*\)/,
      );
      // the create handler's local is `i18nConstraint`, never bare `constraint` — see
      // finding 9/T-163 round 3: a `hasCustomFields && hasTenant` module already declares
      // `constraint?: QueryStatement` as a method parameter (the add-translation probe),
      // so redeclaring `constraint` here was a TS2451 block-scoped collision.
      expect(source).to.match(
        /this\.findByIdService\.main\(\s*payload\.id,\s*i18nConstraint,/s,
      );
    });

    it('update handler CALLS coreAddI18nConstraintService.add(constraint, relationLabel, lang.iso6392) and threads it into the read-back', () => {
      const source = render(T.updateHandler, buildTemplateData(TABLE_SCHEMA));
      // mirror the create-handler guard: assert the ACTUAL .add(...) CALL with
      // its args (existing constraint reused, relation label, resolved locale),
      // so removing the .add() re-join while keeping the injection FAILS this test
      expect(source).to.match(
        /this\.coreAddI18nConstraintService\.add\(\s*constraint,\s*'countryI18n',\s*lang\.iso6392\s*\)/,
      );
      expect(source).to.match(
        /this\.findByIdService\.main\(\s*payload\.id,\s*constraint,/s,
      );
    });

    it('create handler still compiles for the embedded fixture (non-regression)', () => {
      const diagnostics = check(T.createHandler, EMBEDDED_SCHEMA);
      expect(diagnostics, formatDiagnostics(diagnostics)).to.have.lengthOf(0);
    });

    it('create handler compiles clean for table + hasCustomFields + hasTenant (finding 9: constraint redeclare, TS2451)', () => {
      const diagnostics = check(T.createHandler, TABLE_CUSTOM_FIELDS_TENANT_SCHEMA);
      expect(diagnostics, formatDiagnostics(diagnostics)).to.have.lengthOf(0);
    });
  });
});
