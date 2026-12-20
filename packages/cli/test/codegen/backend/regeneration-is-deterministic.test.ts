/**
 * Regeneration guard — rendering a backend surface twice from ONE loaded schema
 * is byte-identical
 * (`openspec/changes/pin-module-regeneration-invariants/`, design D5).
 *
 * What this catches is hidden per-render state: a module-level accumulator in a
 * helper, a template mutating `schema.aggregateProperties`, an insertion-ordered
 * `Set` that a previous render seeded. That is the class of defect that would
 * make a regeneration of an existing module differ from a first generation of
 * the same schema, and it is invisible to every single-render test in the suite.
 *
 * KNOWN LIMIT: this pins determinism of the generator SOURCE only. The incident
 * that motivated the change was caused by a `packages/cli/dist/` older than
 * `src/` — an older contract executing against a newer schema — and these tests
 * run against `src/`, so they cannot see it. Closing that gap needs a
 * build-staleness guard on the generation pipeline, recorded as a deferred
 * follow-up (with its reason, entry point and open questions) in
 * `openspec/changes/pin-module-regeneration-invariants/proposal.md`.
 */

import { expect } from 'chai';

import { buildFieldSchemaEntries, buildFieldSchemaImports } from '../../../src/generator/domain/property-mappers.ts';
import { buildBcRelationsModuleEntry } from '../../../src/generator/domain/relations-builder.ts';
import { render } from '../../../src/generator/engine/template-engine.ts';
import { buildTemplateData, withRegenerationFixture } from '../../helpers/regeneration-fixture.ts';

const APPLICATION = 'backend/@app/__module_name__/application';
const DTO = 'backend/@api/__module_name__/dto';

const SURFACES: Record<string, string> = {
  'create-many service': `${APPLICATION}/create/__bounded_context_name__-create-__module_names__.service.ts.eta`,
  'create-one service': `${APPLICATION}/create/__bounded_context_name__-create-__module_name__.service.ts.eta`,
  'create DTO': `${DTO}/__bounded_context_name__-create-__module_name__.dto.ts.eta`,
  'field schema': 'backend/@app/__module_name__/domain/__bounded_context_name__-__module_name__.field-schema.ts.eta',
  'GraphQL SDL': 'backend/@api/__module_name__/graphql/__bounded_context_name__-__module_name__.graphql.eta',
  'update-and-increment-many service': `${APPLICATION}/update/__bounded_context_name__-update-and-increment-__module_names__.service.ts.eta`,
  'update-by-id DTO': `${DTO}/__bounded_context_name__-update-__module_name__-by-id.dto.ts.eta`,
  'update-by-id service': `${APPLICATION}/update/__bounded_context_name__-update-__module_name__-by-id.service.ts.eta`,
  'update-many DTO': `${DTO}/__bounded_context_name__-update-__module_names__.dto.ts.eta`,
  'update-many service': `${APPLICATION}/update/__bounded_context_name__-update-__module_names__.service.ts.eta`,
  'upsert service': `${APPLICATION}/upsert/__bounded_context_name__-upsert-__module_name__.service.ts.eta`,
};

describe('backend codegen — a second render of the same schema is byte-identical', () => {
  for (const [surface, template] of Object.entries(SURFACES)) {
    it(`${surface}: identical across two renders`, () => {
      withRegenerationFixture(({ readOnlySchema }) => {
        const first = render(template, buildTemplateData(readOnlySchema));
        const second = render(template, buildTemplateData(readOnlySchema));

        expect(second, `${surface} differs between renders`).to.equal(first);
      });
    });
  }

  it('field-schema relation imports: identical across two derivations', () => {
    withRegenerationFixture(({ readOnlySchema }) => {
      const first = buildFieldSchemaImports(buildFieldSchemaEntries(readOnlySchema.aggregateProperties));
      const second = buildFieldSchemaImports(buildFieldSchemaEntries(readOnlySchema.aggregateProperties));

      expect(second, 'field-schema relation imports differ between derivations').to.deep.equal(first);
    });
  });

  it('Drizzle relations entry: identical across two derivations', () => {
    withRegenerationFixture(({ readOnlySchema }) => {
      const first = buildBcRelationsModuleEntry(readOnlySchema);
      const second = buildBcRelationsModuleEntry(readOnlySchema);

      expect(second, 'Drizzle relations entry differs between derivations').to.deep.equal(first);
    });
  });
});
