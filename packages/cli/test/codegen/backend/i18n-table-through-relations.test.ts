/**
 * Backend codegen — i18n `table`-strategy READ THROUGH A RELATION.
 *
 * `i18n-table-read.test.ts` covers the ROOT case: an aggregate whose OWN
 * `i18nStrategy` is `table` translates ITSELF. This file covers the
 * cardinality-one RELATION case: a consumer aggregate (itself plain, or
 * itself `table`-i18n too) that has a many-to-one/one-to-one(+field)
 * relation into a `table`-i18n TARGET (mirrors `administrative-area-level-1`
 * → `country`).
 *
 * For every such relation the generated `find`/`find-by-id`/`get`/`paginate`
 * read path (handler + service + resolver + controller) must:
 *  - forward `Content-Language` (resolver/controller) whenever the module is
 *    itself `table`-i18n OR has a qualifying relation;
 *  - guard the nested `add(...)` call on the CLIENT already having requested
 *    the relation — never an unconditional eager-load;
 *  - flatten the companion row onto the relation's own sub-record, typed by
 *    intersection with the target's `@api/graphql` shape (no `as unknown as`);
 *  - emit none of this plumbing for a module with neither condition.
 *
 * Fixtures on disk (`__fixtures__/blueprint/`): `common/country` (table-i18n
 * target, `name`+`slug` isI18n — mirrors the real aggregate),
 * `iam/section` (embedded-i18n target, non-goal control), `iam/tag`
 * (plain target, no i18n at all).
 */

import { expect } from 'chai';
import { dirname } from 'node:path';
import { fileURLToPath } from 'node:url';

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

const TEST_DIR = dirname(fileURLToPath(import.meta.url));
const TEMPLATES_DIR = getTemplatesDir();
const APP = `${TEMPLATES_DIR}/backend/@app/__module_name__`;
const API = `${TEMPLATES_DIR}/backend/@api/__module_name__`;

const T = {
  findByIdController: `${API}/controllers/__bounded_context_name__-find-__module_name__-by-id.controller.ts.eta`,
  findByIdHandler: `${APP}/application/find/__bounded_context_name__-find-__module_name__-by-id.handler.ts.eta`,
  findByIdResolver: `${API}/resolvers/__bounded_context_name__-find-__module_name__-by-id.resolver.ts.eta`,
  findByIdService: `${APP}/application/find/__bounded_context_name__-find-__module_name__-by-id.service.ts.eta`,
  findController: `${API}/controllers/__bounded_context_name__-find-__module_name__.controller.ts.eta`,
  findHandler: `${APP}/application/find/__bounded_context_name__-find-__module_name__.handler.ts.eta`,
  findResolver: `${API}/resolvers/__bounded_context_name__-find-__module_name__.resolver.ts.eta`,
  findService: `${APP}/application/find/__bounded_context_name__-find-__module_name__.service.ts.eta`,
  getController: `${API}/controllers/__bounded_context_name__-get-__module_names__.controller.ts.eta`,
  getHandler: `${APP}/application/get/__bounded_context_name__-get-__module_names__.handler.ts.eta`,
  getResolver: `${API}/resolvers/__bounded_context_name__-get-__module_names__.resolver.ts.eta`,
  getService: `${APP}/application/get/__bounded_context_name__-get-__module_names__.service.ts.eta`,
  paginateController: `${API}/controllers/__bounded_context_name__-paginate-__module_names__.controller.ts.eta`,
  paginateHandler: `${APP}/application/paginate/__bounded_context_name__-paginate-__module_names__.handler.ts.eta`,
  paginateResolver: `${API}/resolvers/__bounded_context_name__-paginate-__module_names__.resolver.ts.eta`,
  paginateService: `${APP}/application/paginate/__bounded_context_name__-paginate-__module_names__.service.ts.eta`,
};

function buildTemplateData(schema: ModuleDefinitionSchema): Record<string, unknown> {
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

/** mirrors `administrative-area-level-1`: plain module, one m2o relation into the table-i18n `common/country`. */
const CONSUMER_SCHEMA: ModuleDefinitionSchema = {
  aggregateName: 'CommonAdministrativeAreaLevel1',
  aggregateProperties: [
    { name: 'id', nullable: false, primaryKey: true, type: 'id' },
    {
      name: 'countryId',
      nullable: false,
      relationship: {
        aggregateName: 'CommonCountry',
        avoidConstraint: true,
        field: 'country',
        modulePath: 'common/country',
        type: 'many-to-one',
      },
      type: 'id',
    },
    { maxLength: 8, name: 'code', nullable: false, type: 'varchar' },
  ],
  boundedContextName: 'common',
  hasAuditing: false,
  hasOAuth: false,
  hasTenant: false,
  moduleName: 'administrative-area-level-1',
  moduleNames: 'administrative-areas-level1',
};

/** hasTenant variant of the consumer above — proves @TenantConstraint indices are untouched. */
const TENANT_CONSUMER_SCHEMA: ModuleDefinitionSchema = {
  ...CONSUMER_SCHEMA,
  aggregateProperties: [
    ...CONSUMER_SCHEMA.aggregateProperties,
    { name: 'tenantId', nullable: false, type: 'id' },
  ],
  hasTenant: true,
};

/** the consumer is ITSELF table-i18n AND has a relation into another table-i18n target (coexistence). */
const COMBO_SCHEMA: ModuleDefinitionSchema = {
  aggregateName: 'BusinessPartnerPortalLegalEntity',
  aggregateProperties: [
    { name: 'id', nullable: false, primaryKey: true, type: 'id' },
    {
      name: 'countryId',
      nullable: false,
      relationship: {
        aggregateName: 'CommonCountry',
        avoidConstraint: true,
        field: 'country',
        modulePath: 'common/country',
        type: 'many-to-one',
      },
      type: 'id',
    },
    { isI18n: true, maxLength: 128, name: 'legalName', nullable: true, type: 'varchar' },
  ],
  boundedContextName: 'business-partner-portal',
  hasAuditing: false,
  hasOAuth: false,
  hasTenant: false,
  i18nStrategy: 'table',
  moduleName: 'legal-entity',
  moduleNames: 'legal-entities',
};

/** relation into an EMBEDDED-i18n target — must emit nothing new (non-goal). */
const EMBEDDED_TARGET_CONSUMER_SCHEMA: ModuleDefinitionSchema = {
  aggregateName: 'IamWidgetEmbeddedTargetConsumer',
  aggregateProperties: [
    { name: 'id', nullable: false, primaryKey: true, type: 'id' },
    {
      name: 'sectionId',
      nullable: true,
      relationship: {
        aggregateName: 'IamSection',
        avoidConstraint: false,
        field: 'section',
        modulePath: 'iam/section',
        type: 'many-to-one',
      },
      type: 'id',
    },
  ],
  boundedContextName: 'iam',
  hasAuditing: false,
  hasOAuth: false,
  hasTenant: false,
  moduleName: 'widget-embedded-target-consumer',
  moduleNames: 'widget-embedded-target-consumers',
};

/** no i18n anywhere, no relation — must render BYTE-IDENTICAL to today. */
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
  moduleName: 'tag',
  moduleNames: 'tags',
};

// Extracts the ORDERED parameter names of the rendered `async main(...)` signature (resolver,
// controller, or handler), stripping each parameter's decorator (`@Args('query')`, `@Body(...)`,
// `@Timezone()`, `@CurrentAccount()`, ...). The closing `)` of the parameter list is always on its
// own line in every one of these templates, which disambiguates it from a decorator's own
// parenthesized argument (e.g. `@Args('query')`) earlier in the same block.
function extractMainParamNames(source: string): string[] {
  const match = source.match(/async main\(([\s\S]*?)\n\s*\)(?::\s*Promise<[\s\S]*?>)?\s*\r?\n\s*\{/);
  if (!match) throw new Error('async main(...) signature not found in rendered output');

  return match[1]
    .split(',')
    .map((line) => line.trim())
    .filter((line) => line.length > 0)
    .map((line) => {
      const withoutDecorator = line.replace(/^@\w+\([^)]*\)\s*/, '');
      const nameMatch = withoutDecorator.match(/^(\w+)/);
      if (!nameMatch) throw new Error(`could not extract a parameter name from '${line}'`);
      return nameMatch[1];
    });
}

function extractTenantConstraintIndex(source: string): number {
  const match = source.match(/@TenantConstraint\(\{[^}]*constraintIndex:\s*(\d+)/);
  if (!match) throw new Error('@TenantConstraint(...) not found in rendered output');
  return Number(match[1]);
}

function withFixturesCwd<T>(fn: () => T): T {
  const previous = process.cwd();
  process.chdir(`${TEST_DIR}/__fixtures__`);
  try {
    return fn();
  } finally {
    process.chdir(previous);
  }
}

describe('backend codegen — i18n table-strategy READ THROUGH A RELATION', () => {
  // ─────────────────────────────────────────────────────────────────────
  // (a) handlers — guarded nested add()
  // ─────────────────────────────────────────────────────────────────────
  describe('(a) read handlers add a guarded, language-filtered companion load for the relation', () => {
    for (const [label, tpl, hasQueryStatement] of [
      ['paginate handler', T.paginateHandler, true],
      ['get handler', T.getHandler, true],
      ['find handler', T.findHandler, true],
      ['find-by-id handler', T.findByIdHandler, false],
    ] as const) {
      describe(label, () => {
        it('injects CoreAddI18nConstraintService for a plain module with a table-i18n relation', () => {
          const out = withFixturesCwd(() => render(tpl, buildTemplateData(CONSUMER_SCHEMA)));
          expect(out).to.match(
            /private\s+readonly\s+coreAddI18nConstraintService:\s*CoreAddI18nConstraintService/,
          );
        });

        it('guards the nested add with the client-requested relation check', () => {
          const out = withFixturesCwd(() => render(tpl, buildTemplateData(CONSUMER_SCHEMA)));

          const guard = hasQueryStatement
            ? /if\s*\(\s*queryStatement\?\.relations\?\.country\s*\|\|\s*constraint\?\.relations\?\.country\s*\)/
            : /if\s*\(\s*constraint\?\.relations\?\.country\s*\)/;
          expect(out).to.match(guard);
        });

        it("emits the nested add with the dotted path 'country.countryI18n'", () => {
          const out = withFixturesCwd(() => render(tpl, buildTemplateData(CONSUMER_SCHEMA)));
          expect(out).to.match(
            /this\.coreAddI18nConstraintService\.add\(\s*constraint,\s*'country\.countryI18n',\s*contentLanguage,?\s*\)/,
          );
        });

        it('a relation into an EMBEDDED-i18n target emits nothing new (non-goal)', () => {
          const out = withFixturesCwd(() =>
            render(tpl, buildTemplateData(EMBEDDED_TARGET_CONSUMER_SCHEMA)),
          );
          expect(out).to.not.contain('CoreAddI18nConstraintService');
          expect(out).to.not.contain('contentLanguage');
        });

        it('emits none of the relation-i18n code for a module without a qualifying relation', () => {
          const out = withFixturesCwd(() => render(tpl, buildTemplateData(PLAIN_SCHEMA)));
          expect(out).to.not.contain('CoreAddI18nConstraintService');
          expect(out).to.not.contain('ContentLanguage');
          expect(out).to.not.contain('contentLanguage');
        });

        it('when the module is ITSELF table-i18n AND has the relation, both calls coexist sharing one contentLanguage', () => {
          const out = withFixturesCwd(() => render(tpl, buildTemplateData(COMBO_SCHEMA)));

          // exactly one contentLanguage declaration
          expect(out.match(/const contentLanguage = /g)?.length ?? 0).to.equal(1);
          // root add (own companion)
          expect(out).to.match(
            /this\.coreAddI18nConstraintService\.add\(\s*constraint,\s*'legalEntityI18n',\s*contentLanguage,?\s*\)/,
          );
          // nested add (relation companion)
          expect(out).to.match(
            /this\.coreAddI18nConstraintService\.add\(\s*constraint,\s*'country\.countryI18n',\s*contentLanguage,?\s*\)/,
          );
        });
      });
    }
  });

  // ─────────────────────────────────────────────────────────────────────
  // (b) services — flatten<Relation>I18n
  // ─────────────────────────────────────────────────────────────────────
  describe('(b) read services flatten the related sub-record', () => {
    for (const [label, tpl] of [
      ['paginate service', T.paginateService],
      ['get service', T.getService],
      ['find service', T.findService],
      ['find-by-id service', T.findByIdService],
    ] as const) {
      describe(label, () => {
        it('declares a private flattenCountryI18n method', () => {
          const out = withFixturesCwd(() => render(tpl, buildTemplateData(CONSUMER_SCHEMA)));
          expect(out).to.match(/private\s+flattenCountryI18n\(/);
        });

        it('drops the companion key and exposes the translated fields as scalars, typed by intersection (no as unknown as)', () => {
          const out = withFixturesCwd(() => render(tpl, buildTemplateData(CONSUMER_SCHEMA)));
          expect(out).to.match(/const\s*\{\s*countryI18n,\s*\.\.\.country\s*\}\s*=\s*row\.country/);
          expect(out).to.match(/const\s*\{\s*name,\s*slug\s*\}\s*=\s*countryI18n\?\.\[0\]\s*\?\?\s*\{\}/);
          expect(out).to.match(/CommonCountry\s*&\s*\{/);
          expect(out).to.not.contain('as unknown as');
        });

        it('returns the row untouched when the relation is null or absent', () => {
          const out = withFixturesCwd(() => render(tpl, buildTemplateData(CONSUMER_SCHEMA)));
          expect(out).to.match(/if\s*\(\s*!row\.country\s*\)\s*return\s*row/);
        });

        it('composes with the root flattenI18n when the module is itself table-i18n', () => {
          const out = withFixturesCwd(() => render(tpl, buildTemplateData(COMBO_SCHEMA)));
          expect(out).to.match(/private\s+flattenI18n\(/);
          expect(out).to.match(/private\s+flattenCountryI18n\(/);
        });

        it('a relation into an EMBEDDED-i18n target emits no flatten method (non-goal)', () => {
          const out = withFixturesCwd(() =>
            render(tpl, buildTemplateData(EMBEDDED_TARGET_CONSUMER_SCHEMA)),
          );
          expect(out).to.not.contain('flattenSectionI18n');
        });

        it('emits no flatten method for a module without a qualifying relation', () => {
          const out = withFixturesCwd(() => render(tpl, buildTemplateData(PLAIN_SCHEMA)));
          expect(out).to.not.contain('flattenI18n');
          expect(out).to.not.contain('flattenCountryI18n');
        });
      });
    }
  });

  // ─────────────────────────────────────────────────────────────────────
  // (c) resolvers / controllers — Content-Language forwarding
  // ─────────────────────────────────────────────────────────────────────
  describe('(c) read resolvers/controllers forward Content-Language when the module has a qualifying relation', () => {
    for (const [label, tpl] of [
      ['paginate resolver', T.paginateResolver],
      ['paginate controller', T.paginateController],
      ['get resolver', T.getResolver],
      ['get controller', T.getController],
      ['find resolver', T.findResolver],
      ['find controller', T.findController],
      ['find-by-id resolver', T.findByIdResolver],
      ['find-by-id controller', T.findByIdController],
    ] as const) {
      describe(label, () => {
        it('declares @ContentLanguage() AFTER @Timezone() and threads it into handlerMeta.meta', () => {
          const out = withFixturesCwd(() => render(tpl, buildTemplateData(CONSUMER_SCHEMA)));
          expect(out).to.match(/@Timezone\(\)\s+timezone\?:\s*string,\s*\n\s*@ContentLanguage\(\)\s+contentLanguage\?:\s*string/);
          expect(out).to.match(/meta:\s*\{\s*contentLanguage\s*\}/);
        });

        it('a relation into an EMBEDDED-i18n target does NOT gain the parameter (non-goal)', () => {
          const out = withFixturesCwd(() =>
            render(tpl, buildTemplateData(EMBEDDED_TARGET_CONSUMER_SCHEMA)),
          );
          expect(out).to.not.contain('ContentLanguage');
        });

        it('a module with neither does NOT gain the parameter', () => {
          const out = withFixturesCwd(() => render(tpl, buildTemplateData(PLAIN_SCHEMA)));
          expect(out).to.not.contain('ContentLanguage');
        });

        // The `constraintIndex` a `@TenantConstraint(...)` decorator carries is a POSITIONAL
        // index into `main(...)`'s parameter list. `@ContentLanguage()` is appended AFTER
        // `@Timezone()`, never inserted before `constraint` — so `constraintIndex` must still
        // point at the ACTUAL `constraint` parameter once the trailing Content-Language
        // parameter is present. A test that only compares the literal `@TenantConstraint(...)`
        // line across two renders would stay green even if BOTH renders computed the wrong
        // index the same way — it proves nothing about where `constraint` really sits.
        it('hasTenant: constraintIndex still points at the actual constraint parameter, and @ContentLanguage() follows @Timezone()', () => {
          const out = withFixturesCwd(() => render(tpl, buildTemplateData(TENANT_CONSUMER_SCHEMA)));

          const params = extractMainParamNames(out);
          const timezoneIndex = params.indexOf('timezone');
          const contentLanguageIndex = params.indexOf('contentLanguage');
          expect(timezoneIndex, 'timezone param must be present').to.be.greaterThan(-1);
          expect(contentLanguageIndex, 'contentLanguage param must be present').to.be.greaterThan(-1);
          expect(contentLanguageIndex).to.be.greaterThan(timezoneIndex);

          const constraintIndex = extractTenantConstraintIndex(out);
          expect(
            params[constraintIndex],
            `constraintIndex ${constraintIndex} must resolve to the 'constraint' parameter, got '${params[constraintIndex]}' (params: ${params.join(', ')})`,
          ).to.equal('constraint');
        });
      });
    }
  });
});
