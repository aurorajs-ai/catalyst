/**
 * Backend codegen — consistent input contract for `isI18n: true` fields
 * across the DTO, GraphQL and field-schema layers (add-i18n-embedded-codegen
 * change, design.md D7).
 *
 * Before this change, the DTO/GraphQL/field-schema templates ran every
 * property — including `isI18n: true` ones — through the generic
 * `toCamelCase(prop.name)` + scalar-type mapping path. That produces TWO
 * distinct bugs:
 *
 * 1. Wrong type: an i18n field is declared with a scalar YAML type (e.g.
 *    `varchar`) but PERSISTS as a per-locale jsonb map (design.md D2) — the
 *    generic path emitted `GraphQLString` / `string` instead of the map type.
 * 2. Wrong key (only when the YAML name already carries the `I18n` suffix,
 *    e.g. `labelI18n`): `lodash.camelCase('labelI18n')` produces `labelI18N`
 *    (capital N) — see `i18n-embedded.ts`. The Drizzle schema and the
 *    create/update-by-id recompute both read/write `labelI18n` (lowercase n)
 *    via the `i18n-embedded` helper, so the generic path silently detaches
 *    the DTO/GraphQL contract from the real column.
 *
 * These tests render ALL FOUR layers (DTO create, DTO update-by-id, DTO
 * update-many, DTO read, GraphQL type + all 3 inputs, field-schema) from the
 * SAME schema and assert they agree on both the key and the type — for a
 * base-named field (`label`) AND for a field already named with the `I18n`
 * suffix (`labelI18n`), which is the case that trips the casing bug.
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

function buildSchema(fieldName: string, moduleSuffix: string): ModuleDefinitionSchema {
  return {
    aggregateName: 'IamI18nInputContractSample',
    aggregateProperties: [
      { maxLength: 36, name: 'id', nullable: false, primaryKey: true, type: 'id' },
      { isI18n: true, maxLength: 255, name: fieldName, nullable: true, type: 'varchar' },
    ],
    boundedContextName: 'iam',
    hasAuditing: false,
    hasOAuth: false,
    hasTenant: false,
    i18nStrategy: 'embedded',
    moduleName: `i18n-input-contract-sample-${moduleSuffix}`,
    moduleNames: `i18n-input-contract-samples-${moduleSuffix}`,
  };
}

// Two conventions a YAML author might use for the SAME logical field —
// both MUST resolve to the identical derived key (`labelI18n`, lowercase n).
const NAME_CONVENTIONS: readonly [string, string][] = [
  ['base name (label)', 'label'],
  ['already-suffixed name (labelI18n) — the casing-bug trigger', 'labelI18n'],
];

for (const [label, fieldName] of NAME_CONVENTIONS) {
  describe(`backend codegen — i18n embedded input contract (${label})`, () => {
    const schema = buildSchema(fieldName, fieldName.toLowerCase());
    const templateData = buildTemplateData(schema);

    it('DTO create: emits labelI18n as the property key, typed as the jsonb map (any)', () => {
      const rendered = render(TEMPLATE_DTO_CREATE, templateData);
      expect(rendered).to.contain('labelI18n?: any;');
      expect(rendered).to.not.contain('labelI18N');
    });

    it('DTO update-by-id: emits labelI18n as the property key, typed as the jsonb map (any)', () => {
      const rendered = render(TEMPLATE_DTO_UPDATE_BY_ID, templateData);
      expect(rendered).to.contain('labelI18n?: any;');
      expect(rendered).to.not.contain('labelI18N');
    });

    it('DTO update-many: emits labelI18n as the property key, typed as the jsonb map (any)', () => {
      const rendered = render(TEMPLATE_DTO_UPDATE_MANY, templateData);
      expect(rendered).to.contain('labelI18n?: any;');
      expect(rendered).to.not.contain('labelI18N');
    });

    it('DTO read: emits labelI18n as the property key, typed as the jsonb map (any)', () => {
      const rendered = render(TEMPLATE_DTO_READ, templateData);
      expect(rendered).to.contain('labelI18n?: any;');
      expect(rendered).to.not.contain('labelI18N');
    });

    it('DTO create: does NOT emit the scalar (string) type for the i18n field', () => {
      const rendered = render(TEMPLATE_DTO_CREATE, templateData);
      expect(rendered).to.not.match(/labelI18n\??:\s*string/);
    });

    describe('GraphQL SDL', () => {
      let rendered: string;

      before(() => {
        rendered = render(TEMPLATE_GRAPHQL, templateData);
      });

      it('aggregate type emits labelI18n: JSON (not GraphQLString)', () => {
        const typeBlock = rendered.match(/type IamI18nInputContractSample\s*\{([\s\S]*?)\}/);
        expect(typeBlock, 'aggregate type block must be present').to.not.be.null;
        expect(typeBlock![1]).to.contain('labelI18n: JSON');
        expect(typeBlock![1]).to.not.contain('labelI18N');
        // `label` is not emitted as a plain scalar (it is the jsonb map). Guard
        // the label field specifically — the block DOES now contain
        // `translatedLocales: [GraphQLString!]` (server-managed read-only, Fix 1).
        expect(typeBlock![1]).to.not.match(/\blabel:\s*GraphQLString/);
      });

      it('Create input emits labelI18n: JSON', () => {
        const createBlock = rendered.match(/input IamCreate\w+Input\s*\{([\s\S]*?)\}/);
        expect(createBlock, 'Create input block must be present').to.not.be.null;
        expect(createBlock![1]).to.contain('labelI18n: JSON');
        expect(createBlock![1]).to.not.contain('labelI18N');
      });

      it('UpdateById input emits labelI18n: JSON', () => {
        const updateByIdBlock = rendered.match(/input IamUpdate\w+ByIdInput\s*\{([\s\S]*?)\}/);
        expect(updateByIdBlock, 'UpdateById input block must be present').to.not.be.null;
        expect(updateByIdBlock![1]).to.contain('labelI18n: JSON');
        expect(updateByIdBlock![1]).to.not.contain('labelI18N');
      });

      it('Update (bulk) input emits labelI18n: JSON', () => {
        const updateManyBlock = rendered.match(
          /input IamUpdate\w+Samples[\w-]*Input\s*\{([\s\S]*?)\}/,
        );
        expect(updateManyBlock, 'Update bulk input block must be present').to.not.be.null;
        expect(updateManyBlock![1]).to.contain('labelI18n: JSON');
        expect(updateManyBlock![1]).to.not.contain('labelI18N');
      });

      it('does NOT emit the derived search-text/translated-locales columns as INPUT fields (not YAML props)', () => {
        expect(rendered).to.not.contain('labelI18nSearchText');
        // translatedLocales IS now a server-managed READ-ONLY field on the read
        // `type` (Fix 1) — but must never appear on a write input. Scope the
        // guard to the three input blocks.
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
      it('emits a scalar entry named labelI18n, typed jsonb', () => {
        const entries = buildFieldSchemaEntries(schema.aggregateProperties);
        const entry = entries.find((e) => e.name === 'labelI18n');
        expect(entry, 'labelI18n entry must be present').to.not.be.undefined;
        expect(entry).to.include({ kind: 'scalar', type: 'jsonb' });
      });

      it('does NOT emit the lodash-mangled labelI18N entry', () => {
        const entries = buildFieldSchemaEntries(schema.aggregateProperties);
        expect(entries.some((e) => e.name === 'labelI18N')).to.equal(false);
      });

      it('does NOT carry over the declared scalar maxLength (255) onto the jsonb entry', () => {
        const entries = buildFieldSchemaEntries(schema.aggregateProperties);
        const entry = entries.find((e) => e.name === 'labelI18n');
        expect(entry).to.not.have.property('maxLength');
      });
    });
  });
}

describe('backend codegen — i18n embedded input contract cross-layer agreement', () => {
  it('the key emitted by DTO, GraphQL and field-schema is IDENTICAL to the Drizzle schema jsonb column key', () => {
    const schema = buildSchema('label', 'cross-layer');
    const templateData = buildTemplateData(schema);

    const dtoRendered = render(TEMPLATE_DTO_CREATE, templateData);
    const graphqlRendered = render(TEMPLATE_GRAPHQL, templateData);
    const entries = buildFieldSchemaEntries(schema.aggregateProperties);
    const drizzleRendered = render(
      'backend/@app/__module_name__/infrastructure/drizzle/__bounded_context_name__-drizzle-__module_name__.schema.ts.eta',
      { ...templateData, i18nStrategy: 'embedded' },
    );

    expect(dtoRendered).to.contain('labelI18n');
    expect(graphqlRendered).to.contain('labelI18n');
    expect(entries.some((e) => e.name === 'labelI18n')).to.equal(true);
    expect(drizzleRendered).to.contain("labelI18n: jsonb('label_i18n')");
  });
});
