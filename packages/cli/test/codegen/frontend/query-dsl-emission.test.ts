/**
 * Frontend codegen — Aurora Query DSL emission coverage (F4 round1, ITEM 3).
 *
 * F4 ported the frontend's generated modules from the legacy Sequelize wire
 * shape (`[Operator.iLike]`, `$assoc.col$`, `[['col','ASC']]`) to the Aurora
 * Query DSL (`QueryStatementInput`, bare operator leaves, a `relations`
 * node, `[{ field, dir }]` order). These tests pin the DSL shapes the
 * templates emit TODAY so a future revert to the legacy shape fails loudly
 * here instead of surfacing as a runtime "Unknown relation" / GraphQL
 * validation error (see ITEM 1 in this same round).
 *
 * Fixture: `iam/tag` (`front.embedSupport: true`, `front.detailMode: dialog`,
 * a many-to-one `tenantId` FK with no relational widget) — one schema
 * exercises both assertions:
 *   (a) `__module_name__.graphql.ts.eta` — the paginate/get/find operations
 *       declare `$query`/`$constraint` as `QueryStatementInput`.
 *   (b) `__module_name__.resolvers.ts.eta` — the list resolver derives the
 *       `relations` node via `getRelationsNode` and sorts via `buildSortOrder`.
 *   (b) `__module_name__-list.component.ts.eta` — the embed `constraint`
 *       factory emits a bare-operator leaf (`{ eq: ... }`), not a bracketed
 *       Sequelize operator or a `$dollar$` relation path.
 */

import { expect } from 'chai';
import { dirname, join } from 'node:path';
import { fileURLToPath } from 'node:url';

import type { ModuleDefinitionSchema } from '../../../src/generator/domain/model.js';

import {
  GENDER,
  PROPERTY_TYPE,
  RELATIONSHIP_TYPE,
} from '../../../src/generator/domain/config.js';
import { hasI18nProperties } from '../../../src/generator/domain/property-filters.js';
import { loadSchema } from '../../../src/generator/domain/schema-loader.js';
import { WidgetType } from '../../../src/generator/domain/widget-type.js';
import { render } from '../../../src/generator/engine/template-engine.js';

const TEST_DIR = dirname(fileURLToPath(import.meta.url));
const FIXTURES_DIR = join(TEST_DIR, '__fixtures__');

/** Mirror of the runtime `templateData` bag in `handler-utils.ts::buildOptions`. */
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

const TEMPLATE_GRAPHQL =
  'frontend/module/__module_name__/data-access/__module_name__.graphql.ts.eta';
const TEMPLATE_RESOLVERS =
  'frontend/module/__module_name__/data-access/__module_name__.resolvers.ts.eta';
const TEMPLATE_LIST =
  'frontend/module/__module_name__/features/__module_name__-list.component.ts.eta';

function withFixturesCwd<T>(fn: () => T): T {
  const previous = process.cwd();
  process.chdir(FIXTURES_DIR);
  try {
    return fn();
  } finally {
    process.chdir(previous);
  }
}

describe('frontend codegen — Aurora Query DSL emission', () => {
  describe('__module_name__.graphql.ts.eta', () => {
    it('declares $query and $constraint as QueryStatementInput on the paginate operation', () => {
      withFixturesCwd(() => {
        const schema = loadSchema('iam', 'tag');
        const out = render(TEMPLATE_GRAPHQL, buildTemplateData(schema));

        const paginationMatch = out.match(
          /export const paginationQuery: TypedDocumentNode<\w+, \w+> = gql`([\s\S]*?)`;/,
        );
        expect(paginationMatch, 'paginationQuery must be present').to.not.equal(null);
        const paginationQuery = paginationMatch![1];

        expect(paginationQuery).to.match(/\$query:\s*QueryStatementInput/);
        expect(paginationQuery).to.match(/\$constraint:\s*QueryStatementInput/);

        // Regression: no legacy Sequelize-flavored input type name.
        expect(out).to.not.include('Sequelize');
      });
    });

    it('declares $query and $constraint as QueryStatementInput on the find/get operations too', () => {
      withFixturesCwd(() => {
        const schema = loadSchema('iam', 'tag');
        const out = render(TEMPLATE_GRAPHQL, buildTemplateData(schema));

        const getMatch = out.match(/export const getQuery: TypedDocumentNode<\w+, \w+> = gql`([\s\S]*?)`;/);
        const findMatch = out.match(/export const findQuery: TypedDocumentNode<\w+, \w+> = gql`([\s\S]*?)`;/);
        expect(getMatch, 'getQuery must be present').to.not.equal(null);
        expect(findMatch, 'findQuery must be present').to.not.equal(null);

        for (const query of [getMatch![1], findMatch![1]]) {
          expect(query).to.match(/\$query:\s*QueryStatementInput/);
          expect(query).to.match(/\$constraint:\s*QueryStatementInput/);
        }
      });
    });
  });

  describe('__module_name__.resolvers.ts.eta', () => {
    it('the list resolver derives `relations` via getRelationsNode and sorts via buildSortOrder', () => {
      withFixturesCwd(() => {
        const schema = loadSchema('iam', 'tag');
        const out = render(TEMPLATE_RESOLVERS, buildTemplateData(schema));

        // A many-to-one FK (tenantId) is present with no relational widget,
        // so the resolver takes the `hasManyToOneFk` branch: `getRelationsNode`
        // is imported and invoked, and its result travels as `relations` on
        // the DSL `query` block.
        expect(out).to.include('getRelationsNode');
        expect(out).to.include('const columns = getTagStandaloneColumns();');
        expect(out).to.include('const relations = getRelationsNode(columns);');
        // The sort comes from the parsed working state; an empty sort still ends in the rowId fallback.
        expect(out).to.match(
          /order:\s*buildSortOrder\(state\.sort \? \[\{ id: state\.sort\.id, desc: state\.sort\.desc \}\] : \[\]\)/,
        );
        expect(out).to.match(/const query = \{[\s\S]*?relations,[\s\S]*?\};/);

        // Regression: no Sequelize `include` array wiring.
        expect(out).to.not.include('getRelationIncludes');
        expect(out).to.not.match(/\binclude:/);
      });
    });
  });

  describe('__module_name__-list.component.ts.eta', () => {
    it('the embed constraint factory emits a bare-operator DSL leaf, not a bracketed/$dollar$ shape', () => {
      withFixturesCwd(() => {
        const schema = loadSchema('iam', 'tag');
        const out = render(TEMPLATE_LIST, buildTemplateData(schema));

        // `front.embedSupport: true` on the fixture emits the parent-filter
        // constraint factory with a bare `{ eq: ... }` leaf.
        expect(out).to.match(
          /return pf \? \{ \[pf\.field\]: \{ eq: pf\.value \} \} : null;/,
        );

        // Regression: neither the legacy bracketed `Operator` enum reference
        // (`[Operator.eq]`, `[Operator.iLike]`, …) nor the Sequelize
        // `$assoc.col$` dollar-quoted relation path ever appears. (F4 round2,
        // ITEM 4: the previous strings — `'[eq]'` and `/\$\{.*\}\$/` — never
        // matched the real legacy shape: the project's own legacy anti-pattern
        // used the bracket-COMPUTED-property form `[Operator.eq]`, not the
        // quoted string `'[eq]'`; and the dollar-relation path has no curly
        // braces at all, so `${...}$` can never match a TS template literal
        // or anything else real code emits.)
        expect(out).to.not.include('[Operator.');
        expect(out).to.not.match(/\$[\w.]+\$/);
      });
    });
  });
});
