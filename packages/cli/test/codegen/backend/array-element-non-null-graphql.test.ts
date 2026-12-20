/**
 * Regression guard — array fields in GraphQL SDL must emit non-null elements.
 *
 * Requirements (backend-module-generator spec):
 *   - `type: array` fields emit `[X!]` (non-null element) regardless of
 *     `arrayOptions.type` (id, varchar, enum, …).
 *   - Many-to-many `...Ids` input fields emit `[ID!]`.
 *   - The list-level nullability (`!` after `]`) is unchanged and controlled
 *     by the field's `nullable` flag: nullable field → `[X!]`, non-null → `[X!]!`.
 *   - One-to-many / many-to-one relationship types are NOT affected.
 *
 * Fixture: `iam/array-fields-sample` — has:
 *   - `tagIds: array, arrayOptions.type: id, nullable: true`            → scalar array of IDs
 *   - `permissions: array, arrayOptions.type: varchar, nullable: false` → scalar array of varchar
 *   - `roles: many-to-many (isDenormalized: true), nullable: true`      → m2m with roleIds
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
import {
  getGraphqlCreateType,
  getGraphqlType,
  getGraphqlUpdateType,
} from '../../../src/generator/domain/property-mappers.ts';
import { loadSchema } from '../../../src/generator/domain/schema-loader.ts';
import { WidgetType } from '../../../src/generator/domain/widget-type.ts';
import { render } from '../../../src/generator/engine/template-engine.ts';

const TEST_DIR = dirname(fileURLToPath(import.meta.url));
const FIXTURES_DIR = join(TEST_DIR, '__fixtures__');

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

function withFixturesCwd<T>(fn: () => T): T {
  const previous = process.cwd();
  process.chdir(FIXTURES_DIR);
  try {
    return fn();
  } finally {
    process.chdir(previous);
  }
}

function makeArrayProp(
  overrides: Partial<import('../../../src/generator/domain/model.ts').Property> = {},
): import('../../../src/generator/domain/model.ts').Property {
  return {
    arrayOptions: { type: 'id' },
    name: 'test',
    nullable: true,
    type: 'array',
    ...overrides,
  };
}

describe('backend codegen — GraphQL SDL array-element non-null', () => {
  // ── Unit guards: mapper level ───────────────────────────────────────────────

  describe('getGraphqlType — array branch emits non-null elements', () => {
    it('array of id emits [ID!]', () => {
      expect(getGraphqlType(makeArrayProp({ arrayOptions: { type: 'id' } }))).to.equal('[ID!]');
    });

    it('array of varchar emits [GraphQLString!]', () => {
      expect(getGraphqlType(makeArrayProp({ arrayOptions: { type: 'varchar' } }))).to.equal(
        '[GraphQLString!]',
      );
    });

    it('one-to-many relation still emits [Item] (unchanged)', () => {
      const prop = makeArrayProp({
        arrayOptions: undefined,
        name: 'items',
        relationship: {
          aggregateName: 'Item',
          avoidConstraint: false,
          field: '',
          modulePath: 'app/item',
          type: 'one-to-many',
        },
        type: 'relationship',
      });
      expect(getGraphqlType(prop)).to.equal('[Item]');
    });

    it('many-to-one relation still emits Category (unchanged)', () => {
      const prop = makeArrayProp({
        arrayOptions: undefined,
        name: 'categoryId',
        relationship: {
          aggregateName: 'Category',
          avoidConstraint: false,
          field: 'categoryId',
          modulePath: 'app/category',
          type: 'many-to-one',
        },
        type: 'id',
      });
      expect(getGraphqlType(prop)).to.equal('Category');
    });
  });

  describe('getGraphqlCreateType — array branch emits non-null elements', () => {
    it('array of id emits [ID!]', () => {
      expect(getGraphqlCreateType(makeArrayProp({ arrayOptions: { type: 'id' } }))).to.equal(
        '[ID!]',
      );
    });

    it('array of varchar emits [GraphQLString!]', () => {
      expect(
        getGraphqlCreateType(makeArrayProp({ arrayOptions: { type: 'varchar' } })),
      ).to.equal('[GraphQLString!]');
    });
  });

  describe('getGraphqlUpdateType — array branch emits non-null elements', () => {
    it('array of id emits [ID!]', () => {
      expect(getGraphqlUpdateType(makeArrayProp({ arrayOptions: { type: 'id' } }))).to.equal(
        '[ID!]',
      );
    });

    it('array of varchar emits [GraphQLString!]', () => {
      expect(
        getGraphqlUpdateType(makeArrayProp({ arrayOptions: { type: 'varchar' } })),
      ).to.equal('[GraphQLString!]');
    });
  });

  // ── Render-level guards: template output ────────────────────────────────────

  describe('render-level — SDL output via __bounded_context_name__-__module_name__.graphql.eta', () => {
    let rendered: string;

    before(() => {
      withFixturesCwd(() => {
        const schema = loadSchema('iam', 'array-fields-sample');
        rendered = render(TEMPLATE_GRAPHQL, buildTemplateData(schema));
      });
    });

    // ── 1.2 Scalar array of id ───────────────────────────────────────────────
    describe('scalar array of id (tagIds, nullable: true)', () => {
      it('aggregate type emits [ID!] for tagIds', () => {
        expect(rendered).to.include('tagIds: [ID!]');
      });

      it('aggregate type does NOT emit bare [ID] for tagIds', () => {
        expect(rendered).to.not.match(/tagIds:\s*\[ID\][^!]/);
      });

      it('Create input emits [ID!] for tagIds', () => {
        const createBlock = rendered.match(
          /input IamCreateArrayFieldsSampleInput\s*\{([\s\S]*?)\}/,
        );
        expect(createBlock, 'Create input block must be present').to.not.be.null;
        expect(createBlock![1]).to.include('tagIds: [ID!]');
      });

      it('UpdateById input emits [ID!] for tagIds', () => {
        const updateBlock = rendered.match(
          /input IamUpdateArrayFieldsSampleByIdInput\s*\{([\s\S]*?)\}/,
        );
        expect(updateBlock, 'UpdateById input block must be present').to.not.be.null;
        expect(updateBlock![1]).to.include('tagIds: [ID!]');
      });

      it('Update (bulk) input emits [ID!] for tagIds', () => {
        const updateBulkBlock = rendered.match(
          /input IamUpdateArrayFieldsSamplesInput\s*\{([\s\S]*?)\}/,
        );
        expect(updateBulkBlock, 'Update bulk input block must be present').to.not.be.null;
        expect(updateBulkBlock![1]).to.include('tagIds: [ID!]');
      });

      it('nullable field emits [ID!] without trailing ! (list nullable, element non-null)', () => {
        const aggregateBlock = rendered.match(/type IamArrayFieldsSample\s*\{([\s\S]*?)\}/);
        expect(aggregateBlock, 'aggregate type block must be present').to.not.be.null;
        expect(aggregateBlock![1]).to.include('tagIds: [ID!]');
        expect(aggregateBlock![1]).to.not.include('tagIds: [ID!]!');
      });
    });

    // ── 1.3 Scalar array of varchar ─────────────────────────────────────────
    describe('scalar array of varchar (permissions, nullable: false)', () => {
      it('aggregate type emits [GraphQLString!]! for permissions (non-null list + non-null element)', () => {
        expect(rendered).to.include('permissions: [GraphQLString!]!');
      });

      it('Create input emits [GraphQLString!]! for permissions', () => {
        const createBlock = rendered.match(
          /input IamCreateArrayFieldsSampleInput\s*\{([\s\S]*?)\}/,
        );
        expect(createBlock, 'Create input block must be present').to.not.be.null;
        expect(createBlock![1]).to.include('permissions: [GraphQLString!]!');
      });

      it('UpdateById input emits [GraphQLString!] for permissions (no trailing ! in update)', () => {
        const updateBlock = rendered.match(
          /input IamUpdateArrayFieldsSampleByIdInput\s*\{([\s\S]*?)\}/,
        );
        expect(updateBlock, 'UpdateById input block must be present').to.not.be.null;
        expect(updateBlock![1]).to.include('permissions: [GraphQLString!]');
      });
    });

    // ── 1.4 Many-to-many Ids field ───────────────────────────────────────────
    describe('many-to-many roleIds (nullable: true)', () => {
      it('aggregate type emits [GraphQLString!] for roleIds (element non-null, list nullable)', () => {
        const aggregateBlock = rendered.match(/type IamArrayFieldsSample\s*\{([\s\S]*?)\}/);
        expect(aggregateBlock, 'aggregate type block must be present').to.not.be.null;
        expect(aggregateBlock![1]).to.include('roleIds: [GraphQLString!]');
      });

      it('aggregate type does NOT emit bare [GraphQLString] for roleIds', () => {
        const aggregateBlock = rendered.match(/type IamArrayFieldsSample\s*\{([\s\S]*?)\}/);
        expect(aggregateBlock, 'aggregate type block must be present').to.not.be.null;
        expect(aggregateBlock![1]).to.not.match(/roleIds:\s*\[GraphQLString\][^!]/);
      });

      it('Create input emits [ID!] for roleIds', () => {
        const createBlock = rendered.match(
          /input IamCreateArrayFieldsSampleInput\s*\{([\s\S]*?)\}/,
        );
        expect(createBlock, 'Create input block must be present').to.not.be.null;
        expect(createBlock![1]).to.include('roleIds: [ID!]');
      });

      it('UpdateById input emits [ID!] for roleIds', () => {
        const updateBlock = rendered.match(
          /input IamUpdateArrayFieldsSampleByIdInput\s*\{([\s\S]*?)\}/,
        );
        expect(updateBlock, 'UpdateById input block must be present').to.not.be.null;
        expect(updateBlock![1]).to.include('roleIds: [ID!]');
      });

      it('Update (bulk) input emits [ID!] for roleIds', () => {
        const updateBulkBlock = rendered.match(
          /input IamUpdateArrayFieldsSamplesInput\s*\{([\s\S]*?)\}/,
        );
        expect(updateBulkBlock, 'Update bulk input block must be present').to.not.be.null;
        expect(updateBulkBlock![1]).to.include('roleIds: [ID!]');
      });

      it('Create input does NOT emit bare [ID] for roleIds', () => {
        const createBlock = rendered.match(
          /input IamCreateArrayFieldsSampleInput\s*\{([\s\S]*?)\}/,
        );
        expect(createBlock, 'Create input block must be present').to.not.be.null;
        expect(createBlock![1]).to.not.match(/roleIds:\s*\[ID\][^!]/);
      });
    });

    // ── 1.5 List vs element nullability ─────────────────────────────────────
    describe('list-level nullability is independent from element non-null', () => {
      it('nullable field (tagIds) emits [ID!] — no trailing ! on list', () => {
        // tagIds is nullable: true → list nullable → [ID!] (no trailing list-level !)
        expect(rendered).to.match(/tagIds:\s*\[ID!\]\s*\n/);
        expect(rendered).to.not.include('tagIds: [ID!]!');
      });

      it('non-null field (permissions) emits [GraphQLString!]! — trailing ! on list', () => {
        const aggregateBlock = rendered.match(/type IamArrayFieldsSample\s*\{([\s\S]*?)\}/);
        expect(aggregateBlock, 'aggregate type block must be present').to.not.be.null;
        expect(aggregateBlock![1]).to.include('permissions: [GraphQLString!]!');
      });
    });
  });
});
