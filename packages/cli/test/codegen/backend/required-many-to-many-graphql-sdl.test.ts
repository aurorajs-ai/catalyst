/**
 * Regression guard — `nullable: false` on a relationship NAVIGATION list field
 * (many-to-many / one-to-many) must NOT emit a non-null GraphQL list marker.
 *
 * Requirements (backend-module-generator spec delta,
 * enforce-required-many-to-many-relationships/specs/backend-module-generator/spec.md):
 *   - The navigation field (`[<AggregateName>]`) for many-to-many and
 *     one-to-many relationship properties ALWAYS emits a nullable list,
 *     regardless of the property's `nullable` flag — the navigation
 *     projection is hydrated only when the query constraint includes the
 *     relation; create/update handlers re-read with an empty constraint, so
 *     a non-null list marker crashes with
 *     `Cannot return null for non-nullable field`.
 *   - The many-to-many write-side input field `<singular>Ids: [ID!]` keeps
 *     tracking `nullable` — unchanged by this requirement.
 *
 * Fixture: `iam/required-relation-sample` — has:
 *   - `tags: many-to-many, nullable: false`           → tags / tagIds
 *   - `optionalTags: many-to-many, nullable: true`     → optionalTags / optionalTagIds
 *   - `children: one-to-many, nullable: false`
 *   - `optionalChildren: one-to-many, nullable: true`
 *
 * F2 (Judgment Day round 1): assertions below are anchored to the field's
 * leading 2-space indentation (`\n {2}<field>: ...`) — NOT a loose `\s*`,
 * which would also match column-0 output. This regression was real: the
 * `.eta` template's comment slurp (`<%_ ... _%>` placed directly before the
 * indented output line) consumed the following line's leading whitespace too,
 * emitting `tags: [IamTag]` at column 0 instead of `  tags: [IamTag]`. The
 * comment was moved to sit right after the branch's opening control line
 * (column 0 itself, nothing to lose) instead of right before the indented
 * field.
 */

import { expect } from 'chai';
import { dirname, join } from 'node:path';
import { fileURLToPath } from 'node:url';

import type { ModuleDefinitionSchema } from '../../../src/generator/domain/model.ts';

import { GENDER, PROPERTY_TYPE, RELATIONSHIP_TYPE } from '../../../src/generator/domain/config.ts';
import { hasI18nProperties } from '../../../src/generator/domain/property-filters.ts';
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

describe('backend codegen — required many-to-many / one-to-many navigation SDL', () => {
  let rendered: string;
  let aggregateBlock: string;

  before(() => {
    withFixturesCwd(() => {
      const schema = loadSchema('iam', 'required-relation-sample');
      rendered = render(TEMPLATE_GRAPHQL, buildTemplateData(schema));
    });
    const match = rendered.match(/type IamRequiredRelationSample\s*\{([\s\S]*?)\}/);
    expect(match, 'aggregate type block must be present').to.not.be.null;
    aggregateBlock = match![1];
  });

  describe('many-to-many navigation field (tags, nullable: false)', () => {
    it('emits a nullable list, correctly indented — no trailing list-level !', () => {
      expect(aggregateBlock).to.match(/\n {2}tags: \[IamTag\]\n/);
      expect(aggregateBlock).to.not.include('tags: [IamTag]!');
    });

    it('write-side input still tracks nullable (list-level ! present)', () => {
      const createBlock = rendered.match(
        /input IamCreateRequiredRelationSampleInput\s*\{([\s\S]*?)\}/,
      );
      expect(createBlock, 'Create input block must be present').to.not.be.null;
      expect(createBlock![1]).to.include('tagIds: [ID!]!');
    });
  });

  describe('one-to-many navigation field (children, nullable: false)', () => {
    it('emits a nullable list, correctly indented — no trailing list-level !', () => {
      expect(aggregateBlock).to.match(/\n {2}children: \[IamTag\]\n/);
      expect(aggregateBlock).to.not.include('children: [IamTag]!');
    });
  });

  describe('no-regression — nullable: true siblings render identically', () => {
    it('many-to-many nullable: true navigation still emits a correctly-indented nullable list', () => {
      expect(aggregateBlock).to.match(/\n {2}optionalTags: \[IamTag\]\n/);
      expect(aggregateBlock).to.not.include('optionalTags: [IamTag]!');
    });

    it('one-to-many nullable: true navigation still emits a correctly-indented nullable list', () => {
      expect(aggregateBlock).to.match(/\n {2}optionalChildren: \[IamTag\]\n/);
      expect(aggregateBlock).to.not.include('optionalChildren: [IamTag]!');
    });

    it('required (nullable: false) and optional (nullable: true) navigation fields render identically', () => {
      expect(aggregateBlock).to.include('  tags: [IamTag]');
      expect(aggregateBlock).to.include('  optionalTags: [IamTag]');
    });
  });
});
