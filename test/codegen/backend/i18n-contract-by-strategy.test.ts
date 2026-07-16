/**
 * Backend codegen — DTO/GraphQL/field-schema contract branches by
 * `i18nStrategy`, not just `isI18n` (design.md D6, add-i18n-table-codegen
 * change, group 3).
 *
 * Before this change, the DTO/GraphQL/field-schema templates and
 * `isAllowProperty` treated EVERY `isI18n: true` property as the `embedded`
 * strategy's per-locale jsonb map — regardless of what `i18nStrategy` the
 * aggregate actually declared. That is correct for `embedded` (the map IS
 * the physical column) but wrong for `table`: there, the translatable field
 * is a plain scalar column on the COMPANION table, written/read through the
 * `Content-Language` header (design.md D3), never through a jsonb map on the
 * parent. Emitting `nameI18n: JSON` for a `table` aggregate would silently
 * detach the DTO/GraphQL contract from what the companion-aware handlers
 * actually read/write.
 *
 * These tests render the SAME four contract surfaces (DTO create, DTO read,
 * GraphQL type + all 3 inputs, field-schema) for a `table` aggregate and
 * assert the field goes out as its declared scalar type/name — and,
 * side-by-side, re-assert the `embedded` behaviour is untouched (no
 * regression on the add-i18n-embedded-codegen contract).
 */

import { expect } from 'chai';

import type { ModuleDefinitionSchema } from '../../../src/generator/domain/model.js';

import {
  GENDER,
  PROPERTY_TYPE,
  RELATIONSHIP_TYPE,
} from '../../../src/generator/domain/config.js';
import { hasI18nProperties } from '../../../src/generator/domain/property-filters.js';
import { buildFieldSchemaEntries } from '../../../src/generator/domain/property-mappers.js';
import { WidgetType } from '../../../src/generator/domain/widget-type.js';
import { render } from '../../../src/generator/engine/template-engine.js';

const TEMPLATE_DTO_CREATE =
  'backend/@api/__module_name__/dto/__bounded_context_name__-create-__module_name__.dto.ts.eta';
const TEMPLATE_DTO_UPDATE_BY_ID =
  'backend/@api/__module_name__/dto/__bounded_context_name__-update-__module_name__-by-id.dto.ts.eta';
const TEMPLATE_DTO_UPDATE_MANY =
  'backend/@api/__module_name__/dto/__bounded_context_name__-update-__module_names__.dto.ts.eta';
const TEMPLATE_DTO_READ =
  'backend/@api/__module_name__/dto/__bounded_context_name__-__module_name__.dto.ts.eta';
const TEMPLATE_GRAPHQL =
  'backend/@api/__module_name__/graphql/__bounded_context_name__-__module_name__.graphql.eta';

/**
 * Mirrors `buildOptions`' `templateData` shape (handler-utils.ts) — the real
 * generation pipeline always carries `i18nStrategy` alongside `schema`.
 */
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

function buildSchema(
  i18nStrategy: 'embedded' | 'table',
  fieldName: string,
  moduleSuffix: string,
): ModuleDefinitionSchema {
  return {
    aggregateName: 'IamI18nStrategyContractSample',
    aggregateProperties: [
      { maxLength: 36, name: 'id', nullable: false, primaryKey: true, type: 'id' },
      { isI18n: true, maxLength: 255, name: fieldName, nullable: true, type: 'varchar' },
    ],
    boundedContextName: 'iam',
    hasAuditing: false,
    hasOAuth: false,
    hasTenant: false,
    i18nStrategy,
    moduleName: `i18n-strategy-contract-sample-${moduleSuffix}`,
    moduleNames: `i18n-strategy-contract-samples-${moduleSuffix}`,
  };
}

describe('backend codegen — i18n contract by strategy (add-i18n-table-codegen, group 3)', () => {
  describe('table', () => {
    const schema = buildSchema('table', 'name', 'table');
    const templateData = buildTemplateData(schema);

    it('DTO create: emits name as a plain scalar (string), NOT nameI18n/jsonb', () => {
      const rendered = render(TEMPLATE_DTO_CREATE, templateData);
      expect(rendered).to.match(/\bname\??:\s*string;/);
      expect(rendered).to.not.contain('nameI18n');
    });

    it('DTO update-by-id: emits name as a plain scalar (string), NOT nameI18n/jsonb', () => {
      const rendered = render(TEMPLATE_DTO_UPDATE_BY_ID, templateData);
      expect(rendered).to.match(/\bname\??:\s*string;/);
      expect(rendered).to.not.contain('nameI18n');
    });

    it('DTO update-many: emits name as a plain scalar (string), NOT nameI18n/jsonb', () => {
      const rendered = render(TEMPLATE_DTO_UPDATE_MANY, templateData);
      expect(rendered).to.match(/\bname\??:\s*string;/);
      expect(rendered).to.not.contain('nameI18n');
    });

    it('DTO read: emits name as a plain scalar (string), NOT nameI18n/jsonb', () => {
      const rendered = render(TEMPLATE_DTO_READ, templateData);
      expect(rendered).to.match(/\bname\??:\s*string;/);
      expect(rendered).to.not.contain('nameI18n');
    });

    it('none of the four DTOs emit translated_locales/translatedLocales as an input field', () => {
      for (const tpl of [
        TEMPLATE_DTO_CREATE,
        TEMPLATE_DTO_UPDATE_BY_ID,
        TEMPLATE_DTO_UPDATE_MANY,
        TEMPLATE_DTO_READ,
      ]) {
        const rendered = render(tpl, templateData);
        expect(rendered).to.not.contain('translatedLocales');
      }
    });

    describe('GraphQL SDL', () => {
      let rendered: string;

      before(() => {
        rendered = render(TEMPLATE_GRAPHQL, templateData);
      });

      it('aggregate type emits name: GraphQLString (not JSON, not nameI18n)', () => {
        const typeBlock = rendered.match(/type IamI18nStrategyContractSample\s*\{([\s\S]*?)\}/);
        expect(typeBlock, 'aggregate type block must be present').to.not.be.null;
        expect(typeBlock![1]).to.match(/\bname:\s*GraphQLString/);
        expect(typeBlock![1]).to.not.contain('nameI18n');
        expect(typeBlock![1]).to.not.contain('JSON');
      });

      it('Create input emits name: GraphQLString (not nameI18n: JSON)', () => {
        const createBlock = rendered.match(/input IamCreate\w+Input\s*\{([\s\S]*?)\}/);
        expect(createBlock, 'Create input block must be present').to.not.be.null;
        expect(createBlock![1]).to.match(/\bname:\s*GraphQLString/);
        expect(createBlock![1]).to.not.contain('nameI18n');
      });

      it('UpdateById input emits name: GraphQLString (not nameI18n: JSON)', () => {
        const updateByIdBlock = rendered.match(/input IamUpdate\w+ByIdInput\s*\{([\s\S]*?)\}/);
        expect(updateByIdBlock, 'UpdateById input block must be present').to.not.be.null;
        expect(updateByIdBlock![1]).to.match(/\bname:\s*GraphQLString/);
        expect(updateByIdBlock![1]).to.not.contain('nameI18n');
      });

      it('Update (bulk) input emits name: GraphQLString (not nameI18n: JSON)', () => {
        const updateManyBlock = rendered.match(
          /input IamUpdate\w+Samples[\w-]*Input\s*\{([\s\S]*?)\}/,
        );
        expect(updateManyBlock, 'Update bulk input block must be present').to.not.be.null;
        expect(updateManyBlock![1]).to.match(/\bname:\s*GraphQLString/);
        expect(updateManyBlock![1]).to.not.contain('nameI18n');
      });

      it('does NOT emit translated_locales/translatedLocales as an INPUT field (read type may expose it — Fix 1)', () => {
        // translatedLocales is a server-managed READ-ONLY field: the aggregate
        // read `type` DOES expose it (judgment-day Fix 1), but NONE of the three
        // write inputs may carry it. Scope the guard to the input blocks.
        for (const re of [
          /input IamCreate\w+Input\s*\{([\s\S]*?)\}/,
          /input IamUpdate\w+ByIdInput\s*\{([\s\S]*?)\}/,
          /input IamUpdate\w+Samples[\w-]*Input\s*\{([\s\S]*?)\}/,
        ]) {
          const block = rendered.match(re);
          expect(block, `input block ${re} must be present`).to.not.be.null;
          expect(block![1]).to.not.contain('translatedLocales');
        }
      });
    });

    describe('field-schema', () => {
      it('emits a scalar entry named name, typed varchar (its declared type — not jsonb)', () => {
        const entries = buildFieldSchemaEntries(schema.aggregateProperties, schema.i18nStrategy);
        const entry = entries.find((e) => e.name === 'name');
        expect(entry, 'name entry must be present').to.not.be.undefined;
        expect(entry).to.include({ kind: 'scalar', type: 'varchar' });
        expect(entries.some((e) => e.name === 'nameI18n')).to.equal(false);
      });

      it('carries over the declared scalar maxLength (255) — table is a real scalar column', () => {
        const entries = buildFieldSchemaEntries(schema.aggregateProperties, schema.i18nStrategy);
        const entry = entries.find((e) => e.name === 'name');
        expect(entry).to.include({ maxLength: 255 });
      });
    });
  });

  // ─────────────────────────────────────────────────────────────────────
  // design.md D6b — under `table`, an isI18n field's OUTPUT (read type / read
  // DTO) is ALWAYS nullable regardless of the YAML `nullable`, because the
  // core-back i18n join is a LEFT JOIN (a row may have no translation in the
  // requested Content-Language); its INPUT (create/update) keeps the YAML
  // nullability (writing a translation still requires the non-null field).
  // The fixture uses a NON-NULL i18n field so output-vs-input can actually
  // diverge (a nullable field would be optional on both sides).
  // ─────────────────────────────────────────────────────────────────────
  describe('table — D6b output nullable, input required (nullable:false field)', () => {
    const schema: ModuleDefinitionSchema = {
      aggregateName: 'IamI18nD6bSample',
      aggregateProperties: [
        { maxLength: 36, name: 'id', nullable: false, primaryKey: true, type: 'id' },
        { isI18n: true, maxLength: 255, name: 'name', nullable: false, type: 'varchar' },
      ],
      boundedContextName: 'iam',
      hasAuditing: false,
      hasOAuth: false,
      hasTenant: false,
      i18nStrategy: 'table',
      moduleName: 'i18n-d6b-sample',
      moduleNames: 'i18n-d6b-samples',
    };
    const templateData = buildTemplateData(schema);

    it('GraphQL read type: name is NULLABLE (no !) even though the YAML declares nullable:false', () => {
      const rendered = render(TEMPLATE_GRAPHQL, templateData);
      const typeBlock = rendered.match(/type IamI18nD6bSample\s*\{([\s\S]*?)\}/);
      expect(typeBlock, 'aggregate type block must be present').to.not.be.null;
      expect(typeBlock![1]).to.match(/\bname:\s*GraphQLString(?!!)/);
      expect(typeBlock![1]).to.not.match(/\bname:\s*GraphQLString!/);
    });

    it('GraphQL Create input: name STAYS required (GraphQLString!) — input keeps YAML nullability', () => {
      const rendered = render(TEMPLATE_GRAPHQL, templateData);
      const createBlock = rendered.match(/input IamCreate\w+Input\s*\{([\s\S]*?)\}/);
      expect(createBlock, 'Create input block must be present').to.not.be.null;
      expect(createBlock![1]).to.match(/\bname:\s*GraphQLString!/);
    });

    it('read DTO: name is OPTIONAL (name?:) even though the YAML declares nullable:false', () => {
      const rendered = render(TEMPLATE_DTO_READ, templateData);
      expect(rendered).to.match(/\bname\?:\s*string;/);
      expect(rendered).to.not.match(/\bname:\s*string;/);
    });

    it('create DTO: name STAYS required (name:) — input keeps YAML nullability', () => {
      const rendered = render(TEMPLATE_DTO_CREATE, templateData);
      expect(rendered).to.match(/\bname:\s*string;/);
      expect(rendered).to.not.match(/\bname\?:\s*string;/);
    });
  });

  describe('embedded (no-regression)', () => {
    const schema = buildSchema('embedded', 'label', 'embedded');
    const templateData = buildTemplateData(schema);

    it('DTO create: still emits labelI18n typed as the jsonb map (any), unchanged', () => {
      const rendered = render(TEMPLATE_DTO_CREATE, templateData);
      expect(rendered).to.contain('labelI18n?: any;');
      expect(rendered).to.not.match(/\blabel\??:\s*string/);
    });

    it('GraphQL type still emits labelI18n: JSON, unchanged', () => {
      const rendered = render(TEMPLATE_GRAPHQL, templateData);
      const typeBlock = rendered.match(/type IamI18nStrategyContractSample\s*\{([\s\S]*?)\}/);
      expect(typeBlock, 'aggregate type block must be present').to.not.be.null;
      expect(typeBlock![1]).to.contain('labelI18n: JSON');
      // `label` must NOT be emitted as a plain scalar (it lives in the jsonb map).
      // NB: the block DOES now contain `translatedLocales: [GraphQLString!]`
      // (server-managed read-only field, Fix 1) — so guard `label` specifically,
      // not the whole block against the substring `GraphQLString`.
      expect(typeBlock![1]).to.not.match(/\blabel:\s*GraphQLString/);
    });

    it('field-schema still emits a jsonb-typed labelI18n entry, unchanged', () => {
      const entries = buildFieldSchemaEntries(schema.aggregateProperties, schema.i18nStrategy);
      const entry = entries.find((e) => e.name === 'labelI18n');
      expect(entry, 'labelI18n entry must be present').to.not.be.undefined;
      expect(entry).to.include({ kind: 'scalar', type: 'jsonb' });
    });
  });
});
