/**
 * Regression guard — the detail shell MUST read the composite resolver result
 * from BOTH route data keys: `item` (edit routes) and `init` (new routes).
 *
 * Background: the code-writer registers `/new` routes as
 * `resolve: { init: <mod>NewResolver }` and `/edit/:id` routes as
 * `resolve: { item: <mod>DetailResolver }` (see code-writer.ts route emission).
 * The constructor of the generated `<mod>-detail.component.ts` used to read
 * ONLY `data['item']`, so in `new` mode the composite payload (the relation
 * `<rel>Options` arrays prefetched by the NewResolver) was never found and
 * every relation dropdown rendered empty. Reported live on
 * `production-planning/equipment/new` (process / productionCenter / room
 * selects all empty, while the same dropdowns worked in edit mode).
 *
 * The fix reads `data['item'] ?? data['init']` at the two emission points
 * that consume the composite payload: the constructor (composite branch) and
 * the `useAsyncSearchList` initial seed (async widgets).
 *
 * Fixture: `iam/account` — non-i18n aggregate with a many-to-one FK
 * (`clientId` → o-auth/client, search-select widget), the minimal composite
 * resolver scenario.
 */

import { expect } from 'chai';
import { dirname, join } from 'node:path';
import { fileURLToPath } from 'node:url';

import type { ModuleDefinitionSchema } from '../../../src/generator/domain/model.ts';

import { GENDER, PROPERTY_TYPE, RELATIONSHIP_TYPE } from '../../../src/generator/domain/config.ts';
import { hasI18nProperties } from '../../../src/generator/domain/property-filters.ts';
import { loadSchema } from '../../../src/generator/domain/schema-loader.ts';
import { WidgetType } from '../../../src/generator/domain/widget-type.ts';
import { getTemplatesDir, render } from '../../../src/generator/engine/template-engine.ts';

const TEST_DIR = dirname(fileURLToPath(import.meta.url));
const FIXTURES_DIR = join(TEST_DIR, '__fixtures__');
const TEMPLATES_DIR = getTemplatesDir();

const T_DETAIL = `${TEMPLATES_DIR}/frontend/module/__module_name__/features/__module_name__-detail.component.ts.eta`;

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

describe('frontend codegen — detail shell reads composite resolver from item AND init data keys', () => {
  const schema = withFixturesCwd(() => loadSchema('iam', 'account'));

  it('constructor reads the composite payload from data[item] with data[init] fallback (new routes)', () => {
    const out = withFixturesCwd(() => render(T_DETAIL, buildTemplateData(schema)));

    expect(out).to.include(
      "const data = (this.route.snapshot.data['item'] ?? this.route.snapshot.data['init']) as",
    );
    // The broken shape — reading ONLY data['item'] — must not come back.
    expect(out).to.not.include("const data = this.route.snapshot.data['item'] as");
    // The relation options are populated from the merged payload.
    expect(out).to.include('this.clientOptions.set(data?.clientOptions ?? []);');
  });
});
