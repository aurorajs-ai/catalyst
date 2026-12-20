/**
 * Regeneration guard — rendering a frontend surface twice from ONE loaded
 * schema is byte-identical
 * (`openspec/changes/pin-module-regeneration-invariants/`, design D5).
 *
 * The frontend half matters on its own because these templates resolve a
 * relation target's `displayField` by loading the TARGET schema from disk. That
 * cross-schema lookup is the natural home for a per-render cache, and a cache
 * that leaks state between runs is exactly the defect this pins.
 *
 * KNOWN LIMIT: this pins determinism of the generator SOURCE only. The incident
 * that motivated the change was caused by a `packages/cli/dist/` older than
 * `src/`, and these tests run against `src/`. Closing that gap needs a
 * build-staleness guard on the generation pipeline, recorded as a deferred
 * follow-up (with its reason, entry point and open questions) in
 * `openspec/changes/pin-module-regeneration-invariants/proposal.md`.
 */

import { expect } from 'chai';

import { render } from '../../../src/generator/engine/template-engine.ts';
import { buildTemplateData, withRegenerationFixture } from '../../helpers/regeneration-fixture.ts';

const SURFACES: Record<string, string> = {
  'form component': 'frontend/module/__module_name__/features/__module_name__-form.component.ts.eta',
  resolvers: 'frontend/module/__module_name__/data-access/__module_name__.resolvers.ts.eta',
};

describe('frontend codegen — a second render of the same schema is byte-identical', () => {
  for (const [surface, template] of Object.entries(SURFACES)) {
    it(`${surface}: identical across two renders`, () => {
      withRegenerationFixture(({ readOnlySchema }) => {
        const first = render(template, buildTemplateData(readOnlySchema));
        const second = render(template, buildTemplateData(readOnlySchema));

        expect(second, `${surface} differs between renders`).to.equal(first);
      });
    });
  }
});
