/**
 * Cross-BC navigation list field in the GraphQL SDL (tasks.md group 6,
 * `generate-cross-bc-drizzle-relations`).
 *
 * MEASURED, not assumed (tasks.md 6.1's original premise — a generator gap
 * to implement — was checked and found FALSE): `isAllowPath` and
 * `isAllowProperty` never look at bounded context, so a many-to-many/
 * one-to-many navigation field emits identically whether its target is
 * same-BC or cross-BC. `hub.app.accounts` is absent from the COMMITTED
 * `backend/src/@api/hub/app/graphql/hub-app.graphql` only because that file
 * is stale relative to `blueprint/hub/app.module.yaml` (git history: the file
 * was touched several times after `accounts` was added to the YAML without
 * the field ever landing — a regen-without-`--force` or a rejected `.origin`
 * proposal, not a generator defect). This suite is therefore a REGRESSION
 * GUARD, not a red-then-green fix: if bounded-context-aware filtering is
 * ever added to SDL emission, it goes red here. Task 7.3/7.4's regeneration
 * of `hub` is what lands the field in the committed file.
 *
 * Fixture: `probe-owner/widget` -> `probe-target/gadget`, a cross-BC
 * many-to-many mirroring `hub.app.accounts` (pivot same-BC as the owner,
 * target aggregate in a different bounded context).
 */

import { expect } from 'chai';
import { dirname, join } from 'node:path';
import { fileURLToPath } from 'node:url';

import type { ModuleDefinitionSchema } from '../../../src/generator/domain/model.js';

import { GENDER, PROPERTY_TYPE, RELATIONSHIP_TYPE } from '../../../src/generator/domain/config.js';
import { hasI18nProperties } from '../../../src/generator/domain/property-filters.js';
import { buildCrossBcRelationCandidates } from '../../../src/generator/domain/relations-builder.js';
import { loadSchema } from '../../../src/generator/domain/schema-loader.js';
import { WidgetType } from '../../../src/generator/domain/widget-type.js';
import { render } from '../../../src/generator/engine/template-engine.js';

const TEST_DIR = dirname(fileURLToPath(import.meta.url));
const FIXTURES_DIR = join(TEST_DIR, '__fixtures__');
// packages/cli/test/codegen/backend -> packages/cli/test -> packages/cli -> packages -> repo root.
const REPO_ROOT = join(TEST_DIR, '..', '..', '..', '..', '..');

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

function withCwd<T>(dir: string, fn: () => T): T {
  const previous = process.cwd();
  process.chdir(dir);
  try {
    return fn();
  } finally {
    process.chdir(previous);
  }
}

describe('backend codegen — cross-BC navigation list field in the GraphQL SDL (tasks.md group 6)', () => {
  let aggregateBlock: string;

  before(() => {
    withCwd(FIXTURES_DIR, () => {
      const schema = loadSchema('probe-owner', 'widget');
      const rendered = render(TEMPLATE_GRAPHQL, buildTemplateData(schema));
      const match = rendered.match(/type ProbeOwnerWidget\s*\{([\s\S]*?)\}/);
      expect(match, 'aggregate type block must be present').to.not.be.null;
      aggregateBlock = match![1];
    });
  });

  it('emits the cross-BC many-to-many navigation field, as a nullable list (tasks.md 6.1/6.2)', () => {
    expect(aggregateBlock).to.match(/\n {2}gadgets: \[ProbeTargetGadget\]\n/);
    expect(aggregateBlock).to.not.include('gadgets: [ProbeTargetGadget]!');
  });

  describe('hub.app.accounts — end to end against the REAL blueprint/ (tasks.md 6.3)', () => {
    // Reads the real `blueprint/hub/app.module.yaml` (read-only — no write
    // touches `backend/`) so this is verified against the actual declared
    // relation, not a stand-in. Both halves must be present: a schema field
    // without the relations entry fails at runtime; a relations entry
    // without the schema field is unreachable from a client.
    let schema: ModuleDefinitionSchema;
    let hubAppBlock: string;

    before(() => {
      withCwd(REPO_ROOT, () => {
        schema = loadSchema('hub', 'app');
        const rendered = render(TEMPLATE_GRAPHQL, buildTemplateData(schema));
        const match = rendered.match(/type HubApp\s*\{([\s\S]*?)\}/);
        expect(match, 'HubApp type block must be present').to.not.be.null;
        hubAppBlock = match![1];
      });
    });

    it('half 1 — the schema exposes accounts on HubApp, as a nullable list', () => {
      expect(hubAppBlock).to.match(/\n {2}accounts: \[IamAccount\]\n/);
      expect(hubAppBlock).to.not.include('accounts: [IamAccount]!');
    });

    it('half 2 — the cross-BC relations entry exists for hub.app.accounts, targeting iam/account', () => {
      const candidates = buildCrossBcRelationCandidates(schema);
      const accounts = candidates.find((c) => c.relation.label === 'accounts');

      expect(accounts, 'a candidate for hubApp.accounts must be built').to.exist;
      expect(accounts!.targetBoundedContextKebab).to.equal('iam');
      expect(accounts!.targetModuleKebab).to.equal('account');
      expect(accounts!.relation.expression).to.contain('r.many.iamAccount({');
    });
  });
});
