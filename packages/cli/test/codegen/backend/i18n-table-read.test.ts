/**
 * Backend codegen — i18n `table`-strategy READ (add-i18n-table-codegen
 * change, group 5, tasks 5.1/5.2; design.md D5).
 *
 * For an `i18nStrategy: 'table'` aggregate with `isI18n: true` fields, the
 * generated `paginate`/`get`/`find`/`find-by-id` read pipeline becomes
 * i18n-aware, mirroring the `Content-Language` mechanism slice 4 built for
 * writes:
 *
 * - the READ CONTROLLERS and RESOLVERS capture the header via
 *   `@ContentLanguage()` and thread it as a raw string into
 *   `handlerMeta.meta.contentLanguage` (exactly like create/update/delete);
 * - the HANDLERS pass it through WITHOUT requiring it (design.md D11: an
 *   absent/unknown locale falls back server-side to APP_FALLBACK_LANG inside
 *   `CoreAddI18nConstraintService.add(constraint, '<module>I18n',
 *   contentLanguage)`; `'*'` selects every translation) — the relation label
 *   is shared with the Drizzle relations-file registration
 *   (`relations-builder.ts`) so `constraint.relations` and `row.<label>`
 *   line up. WRITE handlers keep their strict guard (see i18n-table-crud);
 * - the SERVICES flatten the joined companion row's translated columns back
 *   onto the parent row before returning (the DTO/GraphQL contract, design.md
 *   D6, exposes them as top-level scalars, not nested under the relation).
 *
 * `relations-builder.ts` registers the parent→companion relation with a REAL
 * query (explicit `from`/`to`, clone of `buildCustomFieldValueRelationEntry`)
 * — NOT the `[]` stub that belongs to the customFieldValues GraphQL
 * field-resolver (a different, unrelated artifact).
 *
 * These are RENDER assertions over the emitted TypeScript (string), not
 * runtime. Non-regression: `embedded` and no-i18n aggregates keep their
 * exact current shape — no content-language plumbing, no relation, no
 * flatten step.
 */

import { expect } from 'chai';

import type { ModuleDefinitionSchema } from '../../../src/generator/domain/model.js';

import {
  GENDER,
  PROPERTY_TYPE,
  RELATIONSHIP_TYPE,
} from '../../../src/generator/domain/config.js';
import { hasI18nProperties } from '../../../src/generator/domain/property-filters.js';
import {
  buildBcRelationsModuleEntry,
  buildI18nTableRelationsModuleEntry,
} from '../../../src/generator/domain/relations-builder.js';
import { WidgetType } from '../../../src/generator/domain/widget-type.js';
import {
  getTemplatesDir,
  render,
} from '../../../src/generator/engine/template-engine.js';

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
  getRawController: `${API}/controllers/__bounded_context_name__-get-raw-__module_names__.controller.ts.eta`,
  getResolver: `${API}/resolvers/__bounded_context_name__-get-__module_names__.resolver.ts.eta`,
  getService: `${APP}/application/get/__bounded_context_name__-get-__module_names__.service.ts.eta`,
  paginateController: `${API}/controllers/__bounded_context_name__-paginate-__module_names__.controller.ts.eta`,
  paginateHandler: `${APP}/application/paginate/__bounded_context_name__-paginate-__module_names__.handler.ts.eta`,
  paginateResolver: `${API}/resolvers/__bounded_context_name__-paginate-__module_names__.resolver.ts.eta`,
  paginateService: `${APP}/application/paginate/__bounded_context_name__-paginate-__module_names__.service.ts.eta`,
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

/** table strategy, i18n fields name/slug — same spec.md scenario fixture as the CRUD suite. */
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

describe('backend codegen — i18n table-strategy READ', () => {
  // ─────────────────────────────────────────────────────────────────────
  // (a) relations-builder — parent→companion relation, REAL query
  // ─────────────────────────────────────────────────────────────────────
  describe('(a) relations-builder registers the parent→companion relation', () => {
    it('registers a countryI18n relation with a REAL from/to query on the parent entry', () => {
      const entry = buildBcRelationsModuleEntry(tableSchema());
      const i18nRelation = entry.relations.find(
        (r) => r.label === 'countryI18n',
      );

      expect(i18nRelation, 'countryI18n relation must be present').to.not.be
        .undefined;
      expect(i18nRelation!.expression).to.match(
        /r\.many\.commonCountryI18n\(\{/,
      );
      expect(i18nRelation!.expression).to.contain('from: r.commonCountry.id');
      expect(i18nRelation!.expression).to.contain(
        'to: r.commonCountryI18n.countryId',
      );
    });

    it('does NOT register a countryI18n relation for an embedded aggregate', () => {
      const entry = buildBcRelationsModuleEntry(EMBEDDED_SCHEMA);
      expect(entry.relations.some((r) => r.label.endsWith('I18n'))).to.equal(
        false,
      );
    });

    it('does NOT register a countryI18n relation for a plain (no i18n) aggregate', () => {
      const entry = buildBcRelationsModuleEntry(PLAIN_SCHEMA);
      expect(entry.relations.some((r) => r.label.endsWith('I18n'))).to.equal(
        false,
      );
    });

    it("builds the companion module's own inverse entry (r.one back to the parent)", () => {
      const entry = buildI18nTableRelationsModuleEntry(tableSchema());
      expect(entry, 'companion module entry must be present').to.not.be.null;
      expect(entry!.key).to.equal('commonCountryI18n');
      expect(entry!.tableSymbol).to.equal('commonCountryI18nTable');
      expect(entry!.relations).to.have.lengthOf(1);
      expect(entry!.relations[0].expression).to.equal('r.one.commonCountry()');
    });

    it('returns null for the companion module entry on an embedded aggregate', () => {
      expect(buildI18nTableRelationsModuleEntry(EMBEDDED_SCHEMA)).to.be.null;
    });

    it('returns null for the companion module entry on a plain (no i18n) aggregate', () => {
      expect(buildI18nTableRelationsModuleEntry(PLAIN_SCHEMA)).to.be.null;
    });
  });

  // ─────────────────────────────────────────────────────────────────────
  // (b) controllers / resolvers thread @ContentLanguage
  // ─────────────────────────────────────────────────────────────────────
  describe('(b) read controllers/resolvers thread @ContentLanguage into handlerMeta.meta', () => {
    for (const [label, tpl] of [
      ['paginate controller', T.paginateController],
      ['paginate resolver', T.paginateResolver],
      ['get controller', T.getController],
      ['get resolver', T.getResolver],
      ['find controller', T.findController],
      ['find resolver', T.findResolver],
      ['find-by-id controller', T.findByIdController],
      ['find-by-id resolver', T.findByIdResolver],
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

    it('embedded paginate controller does NOT thread content-language (non-regression)', () => {
      const out = render(
        T.paginateController,
        buildTemplateData(EMBEDDED_SCHEMA),
      );
      expect(out).to.not.contain('ContentLanguage');
      expect(out).to.not.match(/meta:\s*\{\s*contentLanguage\s*\}/);
    });

    it('plain (no i18n) find-by-id resolver does NOT thread content-language (non-regression)', () => {
      const out = render(T.findByIdResolver, buildTemplateData(PLAIN_SCHEMA));
      expect(out).to.not.contain('ContentLanguage');
    });

    it('get-raw controller is untouched (raw SQL has no queryStatement/constraint to join on)', () => {
      const out = render(T.getRawController, buildTemplateData(tableSchema()));
      expect(out).to.not.contain('ContentLanguage');
    });
  });

  // ─────────────────────────────────────────────────────────────────────
  // (c) handlers require Content-Language and inject the join
  // ─────────────────────────────────────────────────────────────────────
  describe('(c) read handlers — table strategy', () => {
    for (const [label, tpl, serviceCallRegex] of [
      ['paginate handler', T.paginateHandler, /this\.paginateService\.main\(/],
      ['get handler', T.getHandler, /this\.getService\.main\(/],
      ['find handler', T.findHandler, /this\.findService\.main\(/],
      [
        'find-by-id handler',
        T.findByIdHandler,
        /this\.findByIdService\.main\(/,
      ],
    ] as const) {
      describe(label, () => {
        let rendered: string;

        before(() => {
          rendered = render(tpl, buildTemplateData(tableSchema()));
        });

        it('injects CoreAddI18nConstraintService', () => {
          expect(rendered).to.contain('CoreAddI18nConstraintService');
          expect(rendered).to.match(
            /private\s+readonly\s+coreAddI18nConstraintService:\s*CoreAddI18nConstraintService/,
          );
        });

        it('reads contentLanguage from handlerMeta.meta', () => {
          expect(rendered).to.match(/handlerMeta\??\.meta\??\.contentLanguage/);
        });

        it('does NOT require Content-Language — reads fall back server-side to APP_FALLBACK_LANG', () => {
          // core-back's CoreAddI18nConstraintService.add() already resolves a
          // missing/unknown locale to the APP_FALLBACK_LANG env var (and
          // supports '*'); a BadRequest guard here would block that built-in
          // fallback. Writes keep their strict guard — see i18n-table-crud.
          expect(rendered).to.not.contain('BadRequestException');
          expect(rendered).to.not.match(/if\s*\(\s*!\s*contentLanguage\s*\)/);
          expect(rendered).to.not.contain(
            'Content-Language header is required',
          );
        });

        it('injects the join via coreAddI18nConstraintService.add with the shared relation label (pass-through contentLanguage)', () => {
          expect(rendered).to.match(
            /this\.coreAddI18nConstraintService\.add\(\s*constraint,\s*'countryI18n',\s*contentLanguage,?\s*\)/,
          );
        });

        it('still calls the underlying service', () => {
          expect(rendered).to.match(serviceCallRegex);
        });

        it('embedded is unchanged (no content-language plumbing)', () => {
          const out = render(tpl, buildTemplateData(EMBEDDED_SCHEMA));
          expect(out).to.not.contain('CoreAddI18nConstraintService');
          expect(out).to.not.contain('BadRequestException');
        });
      });
    }
  });

  // ─────────────────────────────────────────────────────────────────────
  // (d) services flatten the joined companion row
  // ─────────────────────────────────────────────────────────────────────
  describe('(d) read services flatten the companion row onto the parent row', () => {
    describe('paginate service', () => {
      let rendered: string;

      before(() => {
        rendered = render(T.paginateService, buildTemplateData(tableSchema()));
      });

      it('maps pagination.rows through a flatten step', () => {
        expect(rendered).to.match(
          /pagination\.rows\.map\(\s*\(row\)\s*=>\s*this\.flattenI18n\(row\)\s*\)/,
        );
      });

      it('returns the Pagination fields explicitly instead of spreading the class instance', () => {
        // Spreading `pagination` (a `Pagination<T>` class instance from core-back) into a plain
        // object literal drops its prototype (typescript/no-misused-spread) for no benefit — the
        // class carries no methods, only `total`/`count`/`rows`, so naming them is exact and
        // avoids the warning.
        expect(rendered).to.match(
          /return\s*\{\s*total:\s*pagination\.total,\s*count:\s*pagination\.count,\s*rows:\s*pagination\.rows\.map\(\s*\(row\)\s*=>\s*this\.flattenI18n\(row\)\s*\),?\s*\}/,
        );
        expect(rendered).to.not.match(/\{\s*\.\.\.pagination,/);
      });

      it('the flatten step destructures the shared relation label off the row', () => {
        expect(rendered).to.match(
          /const\s*\{\s*countryI18n,\s*\.\.\.base\s*\}\s*=\s*row/,
        );
      });

      it('pulls the i18n field names out of the joined companion row', () => {
        expect(rendered).to.match(
          /const\s*\{\s*name,\s*slug\s*\}\s*=\s*countryI18n\?\.\[0\]\s*\?\?\s*\{\}/,
        );
      });

      it('returns the base row spread with the flattened i18n fields', () => {
        expect(rendered).to.match(
          /return\s*\{\s*\.\.\.base,\s*name,\s*slug\s*\}/,
        );
      });

      it('embedded paginate service is unchanged (no flatten step)', () => {
        const out = render(
          T.paginateService,
          buildTemplateData(EMBEDDED_SCHEMA),
        );
        expect(out).to.not.contain('flattenI18n');
      });
    });

    describe('get service', () => {
      it('maps the array result through the flatten step', () => {
        const rendered = render(T.getService, buildTemplateData(tableSchema()));
        expect(rendered).to.match(
          /\.map\(\s*\(row\)\s*=>\s*this\.flattenI18n\(row\)\s*\)/,
        );
      });

      it('plain (no i18n) get service is unchanged', () => {
        const out = render(T.getService, buildTemplateData(PLAIN_SCHEMA));
        expect(out).to.not.contain('flattenI18n');
      });
    });

    describe('find service (single object)', () => {
      it('flattens the single resolved row when present', () => {
        const rendered = render(
          T.findService,
          buildTemplateData(tableSchema()),
        );
        expect(rendered).to.match(/this\.flattenI18n\(/);
      });
    });

    describe('find-by-id service (single object)', () => {
      it('flattens the single resolved row when present', () => {
        const rendered = render(
          T.findByIdService,
          buildTemplateData(tableSchema()),
        );
        expect(rendered).to.match(/this\.flattenI18n\(/);
      });

      it('embedded find-by-id service is unchanged', () => {
        const out = render(
          T.findByIdService,
          buildTemplateData(EMBEDDED_SCHEMA),
        );
        expect(out).to.not.contain('flattenI18n');
      });
    });
  });
});
