/**
 * Frontend codegen — unified foreign-key predicate across columns, resolvers
 * and list templates (T-122).
 *
 * `__module_name__.columns.ts.eta` already classified BOTH many-to-one AND
 * one-to-one-with-`field` as a foreign-key column (`getRelationBranchKind`
 * returns `'fk'` for either shape). `__module_name__.resolvers.ts.eta` and
 * `__module_name__-list.component.ts.eta` only recognized many-to-one
 * (`hasManyToOneFk`), so a module whose ONLY foreign key was a one-to-one
 * with `field` (e.g. `o-auth/refresh-token.accessTokenId`) got a `relations`
 * column from `columns.ts` that neither the resolver nor the list-component
 * ever requested from the backend — the cell rendered blank in every row.
 *
 * Fixture: `o-auth/refresh-token` (`accessTokenId`, one-to-one + `field:
 * accessToken`, no many-to-one property at all) — the exact shape measured
 * as broken in production (OAuth > Refresh Tokens, `AccessToken` column).
 * Regression fixture: `iam/tag` (many-to-one `tenantId`) — must keep
 * emitting identically to `query-dsl-emission.test.ts`'s existing coverage.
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

describe('frontend codegen — unified foreign-key predicate (T-122)', () => {
  describe('a one-to-one relationship with `field` (o-auth/refresh-token.accessTokenId)', () => {
    it('resolvers.ts.eta requests the relation via getRelationsNode, same as a many-to-one FK', () => {
      withFixturesCwd(() => {
        const schema = loadSchema('o-auth', 'refresh-token');
        const out = render(TEMPLATE_RESOLVERS, buildTemplateData(schema));

        expect(out).to.include('getRelationsNode');
        expect(out).to.match(
          /const columns = getRefreshTokenStandaloneColumns\(\);/,
        );
        expect(out).to.include('const relations = getRelationsNode(columns);');
        expect(out).to.match(/const query = \{[\s\S]*?relations,[\s\S]*?\};/);
      });
    });

    it('list.component.ts.eta declares and forwards `relations`, same as a many-to-one FK', () => {
      withFixturesCwd(() => {
        const schema = loadSchema('o-auth', 'refresh-token');
        const out = render(TEMPLATE_LIST, buildTemplateData(schema));

        expect(out).to.include('getRelationsNode');
        expect(out).to.match(
          /private readonly relations = getRelationsNode\(this\.baseColumns\);/,
        );
        expect(out).to.match(/relations:\s*\(\)\s*=>\s*this\.relations,/);
      });
    });
  });

  describe('a many-to-one relationship (iam/tag.tenantId) — unaffected by the unification', () => {
    it('resolvers.ts.eta still requests the relation via getRelationsNode', () => {
      withFixturesCwd(() => {
        const schema = loadSchema('iam', 'tag');
        const out = render(TEMPLATE_RESOLVERS, buildTemplateData(schema));

        expect(out).to.include('const columns = getTagStandaloneColumns();');
        expect(out).to.include('const relations = getRelationsNode(columns);');
      });
    });

    it('list.component.ts.eta still declares and forwards `relations`', () => {
      withFixturesCwd(() => {
        const schema = loadSchema('iam', 'tag');
        const out = render(TEMPLATE_LIST, buildTemplateData(schema));

        expect(out).to.match(
          /private readonly relations = getRelationsNode\(this\.baseColumns\);/,
        );
        expect(out).to.match(/relations:\s*\(\)\s*=>\s*this\.relations,/);
      });
    });
  });

  describe('a one-to-one relationship WITHOUT `field` (o-auth/access-token.refreshToken, HasOne nav) — must stay excluded', () => {
    it('resolvers.ts.eta does not import getRelationsNode or declare `relations` (no FK on this aggregate)', () => {
      withFixturesCwd(() => {
        const schema = loadSchema('o-auth', 'access-token');
        const out = render(TEMPLATE_RESOLVERS, buildTemplateData(schema));

        // This fixture has ONE relation and it is a HasOne nav (`field: ''`,
        // no many-to-one anywhere) — a predicate that widened to accept any
        // one-to-one regardless of `field` would start importing
        // getRelationsNode here and requesting a relation with no FK column.
        expect(out).to.not.include('getRelationsNode');
        expect(out).to.not.match(/\bconst relations =/);
      });
    });

    it('list.component.ts.eta does not import getRelationsNode or declare `this.relations`', () => {
      withFixturesCwd(() => {
        const schema = loadSchema('o-auth', 'access-token');
        const out = render(TEMPLATE_LIST, buildTemplateData(schema));

        expect(out).to.not.include('getRelationsNode');
        expect(out).to.not.match(/private readonly relations =/);
        expect(out).to.not.match(/relations:\s*\(\)\s*=>/);
      });
    });
  });
});
