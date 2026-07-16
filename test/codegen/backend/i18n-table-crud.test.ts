/**
 * Backend codegen — i18n `table`-strategy CRUD (add-i18n-table-codegen change,
 * group 4, tasks 4.1/4.2; design.md D3/D4/D7).
 *
 * For an `i18nStrategy: 'table'` aggregate with `isI18n: true` fields the
 * generated create/update/delete pipeline becomes i18n-aware, splitting the
 * write between the base table and the `<agg>_i18n` companion table, keyed by
 * the `Content-Language` header:
 *
 * - the create/update-by-id/delete-by-id CONTROLLERS and RESOLVERS capture the
 *   header via `@ContentLanguage()` (param decorator, exactly like `@Timezone()`)
 *   and thread it as a raw string into `handlerMeta.meta.contentLanguage`;
 * - the HANDLERS resolve it via `CoreGetContentLanguageObjectService` (and, for
 *   delete, the base language via `CoreGetFallbackLangService`), require it
 *   (`BadRequestException` when missing), and branch (fallback-lang cascade);
 * - the SERVICES inject a dedicated companion repository
 *   (`<Bc>Drizzle<Module>I18nRepository`) alongside the parent repo and perform
 *   the split persistence: create unions `translated_locales` / inserts the
 *   companion row (PK via `Uuid.generate()`), update writes the companion by
 *   `(<module>Id, langId)`, delete either cascades (base language → drops the
 *   base row + every companion row by `<module>Id`) or removes just the one
 *   companion row + the locale from `translated_locales`.
 *
 * These are RENDER assertions over the emitted TypeScript (string), not runtime.
 * Non-regression: `embedded` and no-i18n aggregates keep their exact current
 * shape — no companion repo, no content-language plumbing.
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

const TEMPLATES_DIR = getTemplatesDir();
const APP = `${TEMPLATES_DIR}/backend/@app/__module_name__`;
const API = `${TEMPLATES_DIR}/backend/@api/__module_name__`;

const T = {
  barrel: `${APP}/index.ts.eta`,
  baseSchema: `${APP}/infrastructure/drizzle/__bounded_context_name__-drizzle-__module_name__.schema.ts.eta`,
  companionRepo: `${APP}/infrastructure/drizzle/__bounded_context_name__-drizzle-__module_name__-i18n.repository.ts.eta`,
  createController: `${API}/controllers/__bounded_context_name__-create-__module_name__.controller.ts.eta`,
  createHandler: `${APP}/application/create/__bounded_context_name__-create-__module_name__.handler.ts.eta`,
  createManyHandler: `${APP}/application/create/__bounded_context_name__-create-__module_names__.handler.ts.eta`,
  createManyService: `${APP}/application/create/__bounded_context_name__-create-__module_names__.service.ts.eta`,
  createResolver: `${API}/resolvers/__bounded_context_name__-create-__module_name__.resolver.ts.eta`,
  createService: `${APP}/application/create/__bounded_context_name__-create-__module_name__.service.ts.eta`,
  deleteController: `${API}/controllers/__bounded_context_name__-delete-__module_name__-by-id.controller.ts.eta`,
  deleteHandler: `${APP}/application/delete/__bounded_context_name__-delete-__module_name__-by-id.handler.ts.eta`,
  deleteManyService: `${APP}/application/delete/__bounded_context_name__-delete-__module_names__.service.ts.eta`,
  deleteResolver: `${API}/resolvers/__bounded_context_name__-delete-__module_name__-by-id.resolver.ts.eta`,
  deleteService: `${APP}/application/delete/__bounded_context_name__-delete-__module_name__-by-id.service.ts.eta`,
  parentRepo: `${APP}/infrastructure/drizzle/__bounded_context_name__-drizzle-__module_name__.repository.ts.eta`,
  updateController: `${API}/controllers/__bounded_context_name__-update-__module_name__-by-id.controller.ts.eta`,
  updateHandler: `${APP}/application/update/__bounded_context_name__-update-__module_name__-by-id.handler.ts.eta`,
  updateResolver: `${API}/resolvers/__bounded_context_name__-update-__module_name__-by-id.resolver.ts.eta`,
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
function tableSchema(
  overrides: Partial<ModuleDefinitionSchema> = {},
): ModuleDefinitionSchema {
  return {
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
    ...overrides,
  };
}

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

describe('backend codegen — i18n table-strategy CRUD', () => {
  // ─────────────────────────────────────────────────────────────────────
  // (a) companion repository template + barrel export
  // ─────────────────────────────────────────────────────────────────────
  describe('(a) companion repository template', () => {
    let rendered: string;

    before(() => {
      rendered = render(T.companionRepo, buildTemplateData(tableSchema()));
    });

    it('emits a repository class extending DrizzleCatalystRepository over the companion table', () => {
      expect(rendered).to.match(
        /export class CommonDrizzleCountryI18nRepository extends DrizzleCatalystRepository</,
      );
    });

    it('binds the companion table symbol, queryKey and aggregateName', () => {
      expect(rendered).to.contain('this.table = commonCountryI18nTable;');
      expect(rendered).to.contain("this.queryKey = 'commonCountryI18n';");
      expect(rendered).to.contain("this.aggregateName = 'CommonCountryI18n';");
    });

    it('imports the companion table symbol from the module barrel', () => {
      expect(rendered).to.match(/\bcommonCountryI18nTable\b/);
    });

    it('leaves a visible note that the repo must be hand-wired into the BC providers (like the parent repo)', () => {
      // design.md D2/blocker-4: @app/<bc>/index.ts (<Bc>Repositories) and the
      // <bc>.module.ts are hand-maintained scaffolds, so the generator cannot
      // auto-register this provider — the note tells the developer to do it.
      expect(rendered.toLowerCase()).to.contain('repositories');
      expect(rendered).to.match(/manual|hand-?wire|register|provider/i);
    });

    it('does NOT emit the repository for an embedded aggregate', () => {
      const out = render(T.companionRepo, buildTemplateData(EMBEDDED_SCHEMA));
      expect(out).to.not.contain('I18nRepository');
      expect(out).to.not.match(/DrizzleCatalystRepository</);
    });

    it('does NOT emit the repository for a table aggregate with no i18n fields', () => {
      const noI18n = tableSchema({
        aggregateProperties: [
          { name: 'id', nullable: false, primaryKey: true, type: 'id' },
          {
            maxLength: 2,
            name: 'iso3166Alpha2',
            nullable: false,
            type: 'varchar',
          },
        ],
      });
      const out = render(T.companionRepo, buildTemplateData(noI18n));
      expect(out).to.not.contain('I18nRepository');
    });
  });

  describe('(a) module barrel export', () => {
    it('exports the companion repository under table + i18n', () => {
      const out = render(T.barrel, buildTemplateData(tableSchema()));
      expect(out).to.match(
        /export\s*\{\s*CommonDrizzleCountryI18nRepository\s*\}\s*from\s*'\.\/infrastructure\/drizzle\/common-drizzle-country-i18n\.repository'/,
      );
    });

    it('does NOT export a companion repository for an embedded aggregate', () => {
      const out = render(T.barrel, buildTemplateData(EMBEDDED_SCHEMA));
      expect(out).to.not.contain('I18nRepository');
    });

    it('does NOT export a companion repository for a table aggregate with no i18n fields', () => {
      const noI18n = tableSchema({
        aggregateProperties: [
          { name: 'id', nullable: false, primaryKey: true, type: 'id' },
          {
            maxLength: 2,
            name: 'iso3166Alpha2',
            nullable: false,
            type: 'varchar',
          },
        ],
      });
      const out = render(T.barrel, buildTemplateData(noI18n));
      expect(out).to.not.contain('I18nRepository');
    });
  });

  // ─────────────────────────────────────────────────────────────────────
  // (b) controllers / resolvers thread @ContentLanguage
  // ─────────────────────────────────────────────────────────────────────
  describe('(b) controllers/resolvers thread @ContentLanguage into handlerMeta.meta', () => {
    for (const [label, tpl] of [
      ['create controller', T.createController],
      ['create resolver', T.createResolver],
      ['update controller', T.updateController],
      ['update resolver', T.updateResolver],
      ['delete controller', T.deleteController],
      ['delete resolver', T.deleteResolver],
    ] as const) {
      describe(label, () => {
        let rendered: string;

        before(() => {
          rendered = render(tpl, buildTemplateData(tableSchema()));
        });

        it('imports ContentLanguage from core-back', () => {
          expect(rendered).to.match(/\bContentLanguage\b/);
          expect(rendered).to.contain("'@aurorajs.dev/core-back'");
        });

        it('declares the @ContentLanguage() param', () => {
          expect(rendered).to.match(
            /@ContentLanguage\(\)\s+contentLanguage\??:\s*string/,
          );
        });

        it('threads it as a raw string into handlerMeta.meta.contentLanguage', () => {
          expect(rendered).to.match(/meta:\s*\{\s*contentLanguage\s*\}/);
        });
      });
    }

    it('embedded controller does NOT thread content-language (non-regression)', () => {
      const out = render(
        T.createController,
        buildTemplateData(EMBEDDED_SCHEMA),
      );
      expect(out).to.not.contain('ContentLanguage');
      expect(out).to.not.match(/meta:\s*\{\s*contentLanguage\s*\}/);
    });

    it('plain (no i18n) resolver does NOT thread content-language (non-regression)', () => {
      const out = render(T.deleteResolver, buildTemplateData(PLAIN_SCHEMA));
      expect(out).to.not.contain('ContentLanguage');
    });
  });

  // ─────────────────────────────────────────────────────────────────────
  // (c) handlers resolve + branch + BadRequest
  // ─────────────────────────────────────────────────────────────────────
  describe('(c) create handler — table strategy', () => {
    let rendered: string;

    before(() => {
      rendered = render(T.createHandler, buildTemplateData(tableSchema()));
    });

    it('injects CoreGetContentLanguageObjectService', () => {
      expect(rendered).to.contain('CoreGetContentLanguageObjectService');
      expect(rendered).to.match(
        /private\s+readonly\s+\w*[cC]ontentLanguage\w*Service/,
      );
    });

    it('resolves the language from handlerMeta.meta.contentLanguage', () => {
      expect(rendered).to.match(/handlerMeta\??\.meta\??\.contentLanguage/);
    });

    it('throws BadRequestException when the language is not resolved', () => {
      expect(rendered).to.contain('BadRequestException');
      expect(rendered).to.match(/if\s*\(\s*!\s*lang\s*\)/);
    });

    it('passes the resolved lang to the create service', () => {
      expect(rendered).to.match(
        /this\.createService\.main\(\s*payload,\s*lang,/,
      );
    });

    it('embedded create handler is unchanged (no content-language plumbing)', () => {
      const out = render(T.createHandler, buildTemplateData(EMBEDDED_SCHEMA));
      expect(out).to.not.contain('CoreGetContentLanguageObjectService');
      expect(out).to.not.contain('BadRequestException');
    });
  });

  describe('(c) delete handler — table strategy resolves fallback + branches', () => {
    let rendered: string;

    before(() => {
      rendered = render(T.deleteHandler, buildTemplateData(tableSchema()));
    });

    it('injects both the content-language and the fallback-lang services', () => {
      expect(rendered).to.contain('CoreGetContentLanguageObjectService');
      expect(rendered).to.contain('CoreGetFallbackLangService');
    });

    it('computes whether the requested language is the base (fallback) language', () => {
      expect(rendered).to.match(/iso6392/);
      expect(rendered).to.match(/fallback/i);
    });

    it('passes the fallback decision to the delete service', () => {
      expect(rendered).to.match(
        /this\.deleteByIdService\.main\([^)]*isFallbackLang/s,
      );
    });

    it('throws BadRequestException when the language is not resolved', () => {
      expect(rendered).to.contain('BadRequestException');
    });

    it('plain (no i18n) delete handler is unchanged', () => {
      const out = render(T.deleteHandler, buildTemplateData(PLAIN_SCHEMA));
      expect(out).to.not.contain('CoreGetContentLanguageObjectService');
      expect(out).to.not.contain('CoreGetFallbackLangService');
    });
  });

  describe('(c) update handler — table strategy', () => {
    let rendered: string;

    before(() => {
      rendered = render(T.updateHandler, buildTemplateData(tableSchema()));
    });

    it('resolves content-language, requires it, and passes lang to the update service', () => {
      expect(rendered).to.contain('CoreGetContentLanguageObjectService');
      expect(rendered).to.contain('BadRequestException');
      expect(rendered).to.match(
        /this\.updateByIdService\.main\(\s*payload,\s*lang,/,
      );
    });
  });

  // ─────────────────────────────────────────────────────────────────────
  // (d) services inject + call the companion repo (split persistence)
  // ─────────────────────────────────────────────────────────────────────
  describe('(d) create service — table strategy', () => {
    let rendered: string;

    before(() => {
      rendered = render(T.createService, buildTemplateData(tableSchema()));
    });

    it('injects the companion repository alongside the parent repository', () => {
      expect(rendered).to.contain('CommonDrizzleCountryI18nRepository');
      expect(rendered).to.match(
        /private\s+readonly\s+repositoryI18n:\s*CommonDrizzleCountryI18nRepository/,
      );
    });

    it('accepts the resolved lang { id, iso6392 } as a parameter', () => {
      expect(rendered).to.match(
        /lang:\s*\{[^}]*id:\s*string[^}]*iso6392:\s*string[^}]*\}/s,
      );
    });

    it('reads the base row to decide create-base vs add-translation', () => {
      expect(rendered).to.match(/this\.repository\.findById\(/);
    });

    it('throws ConflictException when the locale is already translated', () => {
      expect(rendered).to.contain('ConflictException');
    });

    it('unions the locale into translatedLocales when the base already exists', () => {
      expect(rendered).to.contain('translatedLocales');
      expect(rendered).to.match(/new Set\(/);
      expect(rendered).to.match(/lang\.iso6392/);
    });

    it('creates the base row with translatedLocales = [locale] when it does not exist', () => {
      expect(rendered).to.match(/translatedLocales:\s*\[\s*lang\.iso6392\s*\]/);
    });

    it('inserts the companion row with a generated PK, the FK, langId and the i18n fields', () => {
      expect(rendered).to.contain('Uuid.generate()');
      expect(rendered).to.match(/countryId:\s*payload\.id/);
      expect(rendered).to.match(/langId:\s*lang\.id/);
      expect(rendered).to.match(/this\.repositoryI18n\.create\(/);
    });

    it('imports Uuid from core-back', () => {
      expect(rendered).to.match(/\bUuid\b/);
    });

    it('does NOT write the i18n fields into the base row (they live in the companion)', () => {
      // base create must strip name/slug (companion-only columns)
      const baseCreateIdx = rendered.indexOf('this.repository.create(');
      const companionIdx = rendered.indexOf('this.repositoryI18n.create(');
      expect(baseCreateIdx, 'base create not found').to.be.greaterThan(-1);
      expect(companionIdx, 'companion create not found').to.be.greaterThan(-1);
      const baseBlock = rendered.slice(baseCreateIdx, companionIdx);
      expect(baseBlock).to.not.match(/\bname\b:/);
    });
  });

  // ─────────────────────────────────────────────────────────────────────
  // (d) batch/plural create — table strategy (backend item 1, i18n-translations-ui)
  //
  // Before this fix, `-create-__module_names__.*` (the batch/plural create
  // path) had ZERO i18n awareness — it inserted `payload` straight into the
  // base repository regardless of `i18nStrategy`, unlike the SINGULAR create
  // service, which splits base-vs-companion fields and computes
  // `translatedLocales`. This mirrors the same split, applied per batch item.
  // ─────────────────────────────────────────────────────────────────────
  describe('(d) create-many handler — table strategy', () => {
    let rendered: string;

    before(() => {
      rendered = render(T.createManyHandler, buildTemplateData(tableSchema()));
    });

    it('injects CoreGetContentLanguageObjectService', () => {
      expect(rendered).to.contain('CoreGetContentLanguageObjectService');
    });

    it('resolves the language from handlerMeta.meta.contentLanguage', () => {
      expect(rendered).to.match(/handlerMeta\??\.meta\??\.contentLanguage/);
    });

    it('throws BadRequestException when the language is not resolved', () => {
      expect(rendered).to.contain('BadRequestException');
      expect(rendered).to.match(/if\s*\(\s*!\s*lang\s*\)/);
    });

    it('passes the resolved lang to the create-many service', () => {
      expect(rendered).to.match(
        /this\.createService\.main\(\s*payload,\s*lang,/,
      );
    });

    it('embedded create-many handler is unchanged (no content-language plumbing)', () => {
      const out = render(
        T.createManyHandler,
        buildTemplateData(EMBEDDED_SCHEMA),
      );
      expect(out).to.not.contain('CoreGetContentLanguageObjectService');
      expect(out).to.not.contain('BadRequestException');
    });

    it('plain (no i18n) create-many handler is unchanged (non-regression)', () => {
      const out = render(T.createManyHandler, buildTemplateData(PLAIN_SCHEMA));
      expect(out).to.not.contain('CoreGetContentLanguageObjectService');
      expect(out).to.match(
        /this\.createService\.main\(\s*payload,\s*handlerMeta,/,
      );
    });
  });

  describe('(d) create-many service — table strategy', () => {
    let rendered: string;

    before(() => {
      rendered = render(T.createManyService, buildTemplateData(tableSchema()));
    });

    it('injects the companion repository alongside the parent repository', () => {
      expect(rendered).to.contain('CommonDrizzleCountryI18nRepository');
      expect(rendered).to.match(
        /private\s+readonly\s+repositoryI18n:\s*CommonDrizzleCountryI18nRepository/,
      );
    });

    it('accepts the resolved lang { id, iso6392 } as a parameter', () => {
      expect(rendered).to.match(
        /lang:\s*\{[^}]*id:\s*string[^}]*iso6392:\s*string[^}]*\}/s,
      );
    });

    it('loops the payload, splitting base <-> companion per item', () => {
      expect(rendered).to.match(/for\s*\(\s*const\s+item\s+of\s+payload\s*\)/);
      expect(rendered).to.match(/const\s*\{[^}]*\}\s*=\s*item;/s);
    });

    it('reads the base row per item to decide create-base vs add-translation', () => {
      expect(rendered).to.match(/this\.repository\.findById\(\s*item\.id/);
    });

    it('throws ConflictException when the locale is already translated', () => {
      expect(rendered).to.contain('ConflictException');
    });

    it('unions the locale into translatedLocales when the base already exists', () => {
      expect(rendered).to.contain('translatedLocales');
      expect(rendered).to.match(/new Set\(/);
    });

    it('creates the base row with translatedLocales = [locale] when it does not exist', () => {
      expect(rendered).to.match(/translatedLocales:\s*\[\s*lang\.iso6392\s*\]/);
    });

    it('inserts the companion row per item with a generated PK, the FK, langId and the i18n fields', () => {
      expect(rendered).to.contain('Uuid.generate()');
      expect(rendered).to.match(/countryId:\s*item\.id/);
      expect(rendered).to.match(/langId:\s*lang\.id/);
      expect(rendered).to.match(/this\.repositoryI18n\.create\(/);
    });

    it('uses the WhereLeaf shape ({ eq: ... }) in the companion finderQueryStatement, not a raw scalar', () => {
      expect(rendered).to.match(/countryId:\s*\{\s*eq:\s*item\.id\s*\}/);
      expect(rendered).to.match(/langId:\s*\{\s*eq:\s*lang\.id\s*\}/);
    });

    it('does NOT write the i18n fields into the base row (they live in the companion)', () => {
      const baseCreateIdx = rendered.indexOf('this.repository.create(');
      const companionIdx = rendered.indexOf('this.repositoryI18n.create(');
      expect(baseCreateIdx, 'base create not found').to.be.greaterThan(-1);
      expect(companionIdx, 'companion create not found').to.be.greaterThan(-1);
      const baseBlock = rendered.slice(baseCreateIdx, companionIdx);
      expect(baseBlock).to.not.match(/\bname\b:/);
    });

    it('embedded create-many service is unchanged (flat insert, non-regression)', () => {
      const out = render(
        T.createManyService,
        buildTemplateData(EMBEDDED_SCHEMA),
      );
      expect(out).to.not.contain('repositoryI18n');
      expect(out).to.match(/this\.repository\.insert\(/);
    });

    it('plain (no i18n) create-many service is unchanged (flat insert, non-regression)', () => {
      const out = render(T.createManyService, buildTemplateData(PLAIN_SCHEMA));
      expect(out).to.not.contain('repositoryI18n');
      expect(out).to.match(/this\.repository\.insert\(/);
    });
  });

  describe('(d) update service — table strategy', () => {
    let rendered: string;

    before(() => {
      rendered = render(T.updateService, buildTemplateData(tableSchema()));
    });

    it('injects the companion repository', () => {
      expect(rendered).to.contain('CommonDrizzleCountryI18nRepository');
    });

    it('updates the base row', () => {
      expect(rendered).to.match(/this\.repository\.updateById\(/);
    });

    it('updates the companion row by (countryId, langId)', () => {
      expect(rendered).to.match(/this\.repositoryI18n\.updateById\(/);
      expect(rendered).to.match(
        /findArguments:\s*\{[^}]*countryId[^}]*langId[^}]*\}/s,
      );
    });
  });

  describe('(d) delete service — table strategy', () => {
    let rendered: string;

    before(() => {
      rendered = render(T.deleteService, buildTemplateData(tableSchema()));
    });

    it('injects the companion repository', () => {
      expect(rendered).to.contain('CommonDrizzleCountryI18nRepository');
    });

    it('accepts the isFallbackLang decision from the handler', () => {
      expect(rendered).to.match(/isFallbackLang:\s*boolean/);
    });

    it('cascades on base language: deletes the base row and every companion row by countryId', () => {
      expect(rendered).to.match(/this\.repository\.deleteById\(/);
      expect(rendered).to.match(
        /this\.repositoryI18n\.delete\(\s*\{[^}]*queryStatement/s,
      );
      expect(rendered).to.match(/where:\s*\{\s*countryId/);
    });

    it('on a non-base language deletes only that companion row (by countryId + langId)', () => {
      // WhereLeaf shape ({ eq: ... }), not a raw scalar — the companion query
      // DSL `where` field is always an operator object (judgment-day follow-up).
      expect(rendered).to.match(/langId:\s*\{\s*eq:\s*lang\.id\s*\}/);
    });

    it('removes the locale from translatedLocales on a non-base delete', () => {
      expect(rendered).to.contain('translatedLocales');
      expect(rendered).to.match(/filter\(/);
      expect(rendered).to.match(/lang\.iso6392/);
    });
  });

  // ─────────────────────────────────────────────────────────────────────
  // (d) translated_locales emitted in the base schema under table
  // ─────────────────────────────────────────────────────────────────────
  describe('(d) base schema emits translated_locales under table strategy', () => {
    it('emits the translated_locales column for a table aggregate with i18n fields', () => {
      const out = render(T.baseSchema, buildTemplateData(tableSchema()));
      expect(out).to.match(
        /translatedLocales:\s*varchar\('translated_locales'/,
      );
    });

    it('does NOT emit the per-field jsonb i18n columns under table (those live in the companion)', () => {
      const out = render(T.baseSchema, buildTemplateData(tableSchema()));
      expect(out).to.not.contain('nameI18n:');
      expect(out).to.not.contain('nameI18nSearchText:');
    });

    it('embedded still emits translated_locales (non-regression)', () => {
      const out = render(T.baseSchema, buildTemplateData(EMBEDDED_SCHEMA));
      expect(out).to.match(
        /translatedLocales:\s*varchar\('translated_locales'/,
      );
    });

    it('a table aggregate with no i18n fields does NOT emit translated_locales', () => {
      const noI18n = tableSchema({
        aggregateProperties: [
          { name: 'id', nullable: false, primaryKey: true, type: 'id' },
          {
            maxLength: 2,
            name: 'iso3166Alpha2',
            nullable: false,
            type: 'varchar',
          },
        ],
      });
      const out = render(T.baseSchema, buildTemplateData(noI18n));
      expect(out).to.not.contain('translated_locales');
    });
  });

  // ─────────────────────────────────────────────────────────────────────
  // (e) non-regression: embedded/plain services untouched
  // ─────────────────────────────────────────────────────────────────────
  describe('(e) non-regression — embedded/plain services have no companion repo', () => {
    it('embedded create service does not inject a companion repository', () => {
      const out = render(T.createService, buildTemplateData(EMBEDDED_SCHEMA));
      expect(out).to.not.contain('I18nRepository');
    });

    it('plain create service does not inject a companion repository', () => {
      const out = render(T.createService, buildTemplateData(PLAIN_SCHEMA));
      expect(out).to.not.contain('I18nRepository');
    });

    it('embedded delete service is unchanged (no companion, no isFallbackLang)', () => {
      const out = render(T.deleteService, buildTemplateData(EMBEDDED_SCHEMA));
      expect(out).to.not.contain('I18nRepository');
      expect(out).to.not.contain('isFallbackLang');
    });
  });

  // ─────────────────────────────────────────────────────────────────────
  // (f) parent repository generics narrow the BASE-ROW Create/UpdateByIdInput
  //     under table (fix #2, write side — design.md D3/D6). The i18n fields
  //     are companion-only columns and the server-managed translated_locales
  //     is NOT in the @api/graphql input, so the repo's own CreateInput /
  //     UpdateByIdInput generics must diverge from the client DTO:
  //     `Omit<...Input, 'name' | 'slug'> & { translatedLocales }`. Without
  //     this, the base create()/updateById() calls in the write services do
  //     NOT typecheck — a regression the compile-check catches only if the
  //     generic stays narrowed, so this render-string guard pins it directly.
  // ─────────────────────────────────────────────────────────────────────
  describe('(f) parent repository generics — table strategy', () => {
    let rendered: string;

    before(() => {
      rendered = render(T.parentRepo, buildTemplateData(tableSchema()));
    });

    it('narrows the CreateInput generic to Omit<...Input, i18n fields> & { translatedLocales }', () => {
      expect(rendered).to.match(
        /Omit<CommonCreateCountryInput,\s*'name'\s*\|\s*'slug'>\s*&\s*\{\s*translatedLocales:\s*string\[\]\s*\}/,
      );
    });

    it('narrows the UpdateByIdInput generic to Omit<...Input, i18n fields> & { translatedLocales? }', () => {
      expect(rendered).to.match(
        /Omit<CommonUpdateCountryByIdInput,\s*'name'\s*\|\s*'slug'>\s*&\s*\{\s*translatedLocales\?:\s*string\[\]\s*\}/,
      );
    });

    it('does NOT pass the raw client Create/UpdateByIdInput as the base-row generic under table', () => {
      // the exact generic-slot regressions Juez A reverted to: the bare DTO on
      // its own line as the 3rd/4th type argument (with no Omit wrapper)
      expect(rendered).to.not.match(/\n\s*CommonCreateCountryInput,\s*\n/);
      expect(rendered).to.not.match(/\n\s*CommonUpdateCountryByIdInput,\s*\n/);
    });

    it('embedded parent repo keeps the raw client Create/UpdateByIdInput generics (non-regression)', () => {
      const out = render(T.parentRepo, buildTemplateData(EMBEDDED_SCHEMA));
      expect(out).to.not.contain('Omit<');
      expect(out).to.match(/IamCreateRoleInput,/);
      expect(out).to.match(/IamUpdateRoleByIdInput,/);
    });

    it('plain (no i18n) parent repo keeps the raw client generics (non-regression)', () => {
      const out = render(T.parentRepo, buildTemplateData(PLAIN_SCHEMA));
      expect(out).to.not.contain('Omit<');
      expect(out).to.not.contain('translatedLocales');
    });
  });

  // ─────────────────────────────────────────────────────────────────────
  // (g) bulk delete cascades the companion rows under table (fix #4 — design.md
  //     D1/D7). delete-<modules> has no DB constraint on the companion FK, so
  //     without an application-level cascade the bulk delete orphans every
  //     companion row. This guard pins the cascade block (delete the companion
  //     by `<fk> in [...ids]`).
  // ─────────────────────────────────────────────────────────────────────
  describe('(g) bulk delete service cascade — table strategy', () => {
    let rendered: string;

    before(() => {
      rendered = render(T.deleteManyService, buildTemplateData(tableSchema()));
    });

    it('injects the companion repository', () => {
      expect(rendered).to.contain('CommonDrizzleCountryI18nRepository');
    });

    it('cascades: deletes the companion rows by countryId IN the deleted base-row ids', () => {
      expect(rendered).to.match(
        /this\.repositoryI18n\.delete\(\s*\{[\s\S]*?queryStatement/,
      );
      expect(rendered).to.match(
        /where:\s*\{\s*countryId:\s*\{\s*in:\s*countries\.map\(\(row\)\s*=>\s*row\.id\)\s*\}/,
      );
    });

    it('embedded bulk delete does NOT cascade to a companion (non-regression)', () => {
      const out = render(
        T.deleteManyService,
        buildTemplateData(EMBEDDED_SCHEMA),
      );
      expect(out).to.not.contain('I18nRepository');
      expect(out).to.not.match(/repositoryI18n\.delete\(/);
    });

    it('plain (no i18n) bulk delete does NOT cascade to a companion (non-regression)', () => {
      const out = render(T.deleteManyService, buildTemplateData(PLAIN_SCHEMA));
      expect(out).to.not.contain('I18nRepository');
    });
  });
});
