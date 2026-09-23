/**
 * Backend codegen — i18n `table`-strategy SEARCH AND SORT rewrite call
 * (openspec change `i18n-table-search-and-sort`, design D8, tasks 5.1/5.2).
 *
 * `i18n-table-read.test.ts` and `i18n-table-through-relations.test.ts` cover the existing
 * `coreAddI18nConstraintService.add(...)` call, which shapes WHICH translation row loads. This
 * file covers the COMPANION operation: the `find`/`get`/`paginate` handlers also call
 * `coreAddI18nConstraintService.rewriteI18nFieldReferences(...)`, which turns a client's `where`/
 * `order` reference to a translated field (the name it reads after the flatten) into a reference
 * to the companion relation, in the same request language `add()` resolves.
 *
 * Per design D8 the rewrite call is emitted:
 *  - for the aggregate's OWN companion, when `isI18nTable`, unconditionally, with the field list
 *    from `getQueryableI18nFieldNames` (masked-on-read types excluded);
 *  - for EVERY covered cardinality-one relation into a `table`-i18n target, unconditionally
 *    (search must work without the relation requested, design D7) — never guarded by
 *    `queryStatement?.relations?.<rel>`, unlike the nested `add()` call;
 *  - `find-by-id` never gains the call (no client `where`/`order` there).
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

const T = {
  findByIdHandler: `${APP}/application/find/__bounded_context_name__-find-__module_name__-by-id.handler.ts.eta`,
  findHandler: `${APP}/application/find/__bounded_context_name__-find-__module_name__.handler.ts.eta`,
  getHandler: `${APP}/application/get/__bounded_context_name__-get-__module_names__.handler.ts.eta`,
  paginateHandler: `${APP}/application/paginate/__bounded_context_name__-paginate-__module_names__.handler.ts.eta`,
};

const HANDLERS = [
  ['paginate handler', T.paginateHandler],
  ['get handler', T.getHandler],
  ['find handler', T.findHandler],
] as const;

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

/** table strategy, i18n fields name/slug — mirrors `common/country`. */
const ROOT_TABLE_SCHEMA: ModuleDefinitionSchema = {
  aggregateName: 'CommonCountry',
  aggregateProperties: [
    { name: 'id', nullable: false, primaryKey: true, type: 'id' },
    { isI18n: true, maxLength: 128, name: 'name', nullable: false, type: 'varchar' },
    { isI18n: true, maxLength: 160, name: 'slug', nullable: true, type: 'varchar' },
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

/** mirrors `administrative-area-level-1`: plain module, one m2o relation into the table-i18n `common/country`. */
const RELATION_CONSUMER_SCHEMA: ModuleDefinitionSchema = {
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
  ],
  boundedContextName: 'common',
  hasAuditing: false,
  hasOAuth: false,
  hasTenant: false,
  moduleName: 'administrative-area-level-1',
  moduleNames: 'administrative-areas-level1',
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

/** relation into a table-i18n target that declares a masked-on-read (`password`) isI18n field. */
const MASKED_RELATION_CONSUMER_SCHEMA: ModuleDefinitionSchema = {
  aggregateName: 'IamWidgetMaskedTargetConsumer',
  aggregateProperties: [
    { name: 'id', nullable: false, primaryKey: true, type: 'id' },
    {
      name: 'i18nTableMaskedId',
      nullable: true,
      relationship: {
        aggregateName: 'IamI18nTableMasked',
        avoidConstraint: false,
        field: 'i18nTableMasked',
        modulePath: 'iam/i18n-table-masked',
        type: 'many-to-one',
      },
      type: 'id',
    },
  ],
  boundedContextName: 'iam',
  hasAuditing: false,
  hasOAuth: false,
  hasTenant: false,
  moduleName: 'widget-masked-target-consumer',
  moduleNames: 'widget-masked-target-consumers',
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

function withFixturesCwd<T>(fn: () => T): T {
  const previous = process.cwd();
  process.chdir(`${TEST_DIR}/__fixtures__`);
  try {
    return fn();
  } finally {
    process.chdir(previous);
  }
}

describe('backend codegen — i18n table-strategy search/sort rewrite call (design D8)', () => {
  describe('(a) root case — the aggregate is itself table-i18n', () => {
    for (const [label, tpl] of HANDLERS) {
      describe(label, () => {
        it('emits one rewriteI18nFieldReferences call for its own companion, after add()', () => {
          const out = withFixturesCwd(() => render(tpl, buildTemplateData(ROOT_TABLE_SCHEMA)));

          const addIndex = out.indexOf("this.coreAddI18nConstraintService.add(constraint, 'countryI18n'");
          const rewriteIndex = out.indexOf(
            "this.coreAddI18nConstraintService.rewriteI18nFieldReferences(",
          );
          expect(addIndex, 'add() call must be present').to.be.greaterThan(-1);
          expect(rewriteIndex, 'rewriteI18nFieldReferences call must be present').to.be.greaterThan(
            -1,
          );
          expect(rewriteIndex).to.be.greaterThan(addIndex);

          expect(out).to.match(
            /\(\{\s*queryStatement,\s*constraint\s*\}\s*=\s*await\s+this\.coreAddI18nConstraintService\.rewriteI18nFieldReferences\(\s*\{\s*queryStatement,\s*constraint\s*\},\s*'countryI18n',\s*\['name',\s*'slug'\],\s*contentLanguage,?\s*\)\)/,
          );
        });

        it('emits exactly one rewriteI18nFieldReferences call (no relation on this fixture)', () => {
          const out = withFixturesCwd(() => render(tpl, buildTemplateData(ROOT_TABLE_SCHEMA)));
          expect(
            out.match(/rewriteI18nFieldReferences\(/g)?.length ?? 0,
          ).to.equal(1);
        });

        it('embedded/plain aggregate does NOT gain the call (non-regression)', () => {
          const out = withFixturesCwd(() => render(tpl, buildTemplateData(PLAIN_SCHEMA)));
          expect(out).to.not.contain('rewriteI18nFieldReferences');
        });
      });
    }
  });

  describe('(b) relation case — a plain module with a cardinality-one relation into a table-i18n target', () => {
    for (const [label, tpl] of HANDLERS) {
      describe(label, () => {
        it("emits one UNCONDITIONAL rewriteI18nFieldReferences call with the dotted path 'country.countryI18n'", () => {
          const out = withFixturesCwd(() => render(tpl, buildTemplateData(RELATION_CONSUMER_SCHEMA)));

          expect(out).to.match(
            /\(\{\s*queryStatement,\s*constraint\s*\}\s*=\s*await\s+this\.coreAddI18nConstraintService\.rewriteI18nFieldReferences\(\s*\{\s*queryStatement,\s*constraint\s*\},\s*'country\.countryI18n',\s*\['name',\s*'slug'\],\s*contentLanguage,?\s*\)\)/,
          );
        });

        it('the rewrite call for the relation is NOT wrapped in the client-requested-relation guard (design D7)', () => {
          const out = withFixturesCwd(() => render(tpl, buildTemplateData(RELATION_CONSUMER_SCHEMA)));
          // The nested add() call IS guarded; the rewrite call must sit OUTSIDE any
          // `if (queryStatement?.relations?.country || constraint?.relations?.country)` block —
          // search must work even when the relation was never requested (design D7).
          const guardedBlock = out.match(
            /if\s*\(\s*queryStatement\?\.relations\?\.country\s*\|\|\s*constraint\?\.relations\?\.country\s*\)\s*\{([\s\S]*?)\n\s*\}/,
          );
          expect(guardedBlock, 'guarded add() block must be present').to.not.be.null;
          expect(guardedBlock![1]).to.not.contain('rewriteI18nFieldReferences');
        });

        it('a module with neither table-i18n nor a qualifying relation does not gain the call', () => {
          const out = withFixturesCwd(() => render(tpl, buildTemplateData(PLAIN_SCHEMA)));
          expect(out).to.not.contain('rewriteI18nFieldReferences');
        });
      });
    }
  });

  describe('(c) both root and relation — one contentLanguage, two calls', () => {
    for (const [label, tpl] of HANDLERS) {
      describe(label, () => {
        it('emits both rewrite calls, sharing one contentLanguage declaration', () => {
          const out = withFixturesCwd(() => render(tpl, buildTemplateData(COMBO_SCHEMA)));

          expect(out.match(/const contentLanguage = /g)?.length ?? 0).to.equal(1);
          expect(out.match(/rewriteI18nFieldReferences\(/g)?.length ?? 0).to.equal(2);
          expect(out).to.match(
            /'legalEntityI18n',\s*\['legalName'\],\s*contentLanguage/,
          );
          expect(out).to.match(
            /'country\.countryI18n',\s*\['name',\s*'slug'\],\s*contentLanguage/,
          );
        });
      });
    }
  });

  describe('(d) masked-on-read field is excluded from the emitted list', () => {
    for (const [label, tpl] of HANDLERS) {
      describe(label, () => {
        it('the queryable list omits the masked field, root case', () => {
          const out = withFixturesCwd(() =>
            render(
              tpl,
              buildTemplateData({
                ...ROOT_TABLE_SCHEMA,
                aggregateName: 'IamI18nTableMasked',
                aggregateProperties: [
                  { name: 'id', nullable: false, primaryKey: true, type: 'id' },
                  { isI18n: true, maxLength: 120, name: 'label', nullable: false, type: 'varchar' },
                  {
                    isI18n: true,
                    maxLength: 255,
                    name: 'secretPhrase',
                    nullable: true,
                    type: 'password',
                  },
                ],
                moduleName: 'i18n-table-masked',
                moduleNames: 'i18n-table-maskeds',
              }),
            ),
          );

          expect(out).to.match(/'i18NTableMaskedI18n',\s*\['label'\],\s*contentLanguage/);
          expect(out).to.not.contain('secretPhrase');
        });

        it('the queryable list omits the masked field, relation case', () => {
          const out = withFixturesCwd(() =>
            render(tpl, buildTemplateData(MASKED_RELATION_CONSUMER_SCHEMA)),
          );

          expect(out).to.match(
            /'i18NTableMasked\.i18NTableMaskedI18n',\s*\['label'\],\s*contentLanguage/,
          );
          expect(out).to.not.contain('secretPhrase');
        });
      });
    }
  });

  describe('(e) find-by-id never gains the call (no client where/order there)', () => {
    it('root table-i18n aggregate: find-by-id handler is untouched by this change', () => {
      const out = withFixturesCwd(() =>
        render(T.findByIdHandler, buildTemplateData(ROOT_TABLE_SCHEMA)),
      );
      expect(out).to.not.contain('rewriteI18nFieldReferences');
    });

    it('relation into a table-i18n target: find-by-id handler is untouched by this change', () => {
      const out = withFixturesCwd(() =>
        render(T.findByIdHandler, buildTemplateData(RELATION_CONSUMER_SCHEMA)),
      );
      expect(out).to.not.contain('rewriteI18nFieldReferences');
    });
  });
});
