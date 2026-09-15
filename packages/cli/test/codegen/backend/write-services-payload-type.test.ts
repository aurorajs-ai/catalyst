/**
 * Regeneration guard — the six internal write services stay typed against the
 * module-local payload types when the aggregate declares a `readOnly` property
 * (`openspec/changes/pin-module-regeneration-invariants/`, design D3).
 *
 * Falling back to the public `@api/graphql` input removes the backend's own
 * ability to write a readOnly column through its generated service. The
 * fallback is correct ONLY for an aggregate that declares no readOnly property
 * at all, so both directions are asserted from the SAME fixture pair: a
 * one-directional assertion would also pass against a template that hardcoded
 * the payload type and would therefore measure nothing.
 *
 * The assertions are anchored on the `payload:` PARAMETER, not on the presence
 * of `@api/graphql` in the file — the create service legitimately imports the
 * aggregate type from there for its return shape.
 *
 * The existing `readonly-payload-types.test.ts` covers the same choice from
 * hand-built `ModuleDefinitionSchema` literals. This file drives it through the
 * REAL loader, which is where the `readOnly` flag is normalized, and from the
 * same fixture as the other regeneration invariants.
 */

import { expect } from 'chai';

import { render } from '../../../src/generator/engine/template-engine.js';
import { buildTemplateData, withRegenerationFixture } from '../../helpers/regeneration-fixture.js';

const APPLICATION = 'backend/@app/__module_name__/application';

interface WriteService {
  readonly label: string;
  /** Payload parameter expected when the aggregate declares a readOnly property. */
  readonly localPayloadParameter: (suffix: string) => string;
  /** Payload parameter expected when the aggregate declares NO readOnly property. */
  readonly publicInputParameter: (suffix: string) => string;
  readonly template: string;
}

const WRITE_SERVICES: WriteService[] = [
  {
    label: 'create-one',
    localPayloadParameter: (suffix) => `payload: IamCreate${suffix}Payload,`,
    publicInputParameter: (suffix) => `payload: IamCreate${suffix}Input,`,
    template: `${APPLICATION}/create/__bounded_context_name__-create-__module_name__.service.ts.eta`,
  },
  {
    label: 'create-many',
    localPayloadParameter: (suffix) => `payload: IamCreate${suffix}Payload[],`,
    publicInputParameter: (suffix) => `payload: IamCreate${suffix}Input[],`,
    template: `${APPLICATION}/create/__bounded_context_name__-create-__module_names__.service.ts.eta`,
  },
  {
    label: 'upsert',
    localPayloadParameter: (suffix) => `payload: IamCreate${suffix}Payload,`,
    publicInputParameter: (suffix) => `payload: IamCreate${suffix}Input,`,
    template: `${APPLICATION}/upsert/__bounded_context_name__-upsert-__module_name__.service.ts.eta`,
  },
  {
    label: 'update-by-id',
    localPayloadParameter: (suffix) => `payload: IamUpdate${suffix}ByIdPayload,`,
    publicInputParameter: (suffix) => `payload: IamUpdate${suffix}ByIdInput,`,
    template: `${APPLICATION}/update/__bounded_context_name__-update-__module_name__-by-id.service.ts.eta`,
  },
  {
    label: 'update-many',
    localPayloadParameter: (suffix) => `payload: IamUpdate${suffix}sPayload,`,
    publicInputParameter: (suffix) => `payload: IamUpdate${suffix}sInput,`,
    template: `${APPLICATION}/update/__bounded_context_name__-update-__module_names__.service.ts.eta`,
  },
  {
    label: 'update-and-increment-many',
    localPayloadParameter: (suffix) => `payload: IamUpdate${suffix}sPayload,`,
    publicInputParameter: (suffix) => `payload: IamUpdate${suffix}sInput,`,
    template: `${APPLICATION}/update/__bounded_context_name__-update-and-increment-__module_names__.service.ts.eta`,
  },
];

function aggregateSuffix(aggregateName: string): string {
  return aggregateName.replace(/^Iam/, '');
}

describe('backend codegen — internal write services choose their payload type from the readOnly flag', () => {
  describe('an aggregate WITH a readOnly property', () => {
    for (const service of WRITE_SERVICES) {
      it(`${service.label}: takes the module-local payload type, not the public input`, () => {
        withRegenerationFixture(({ readOnlySchema }) => {
          const suffix = aggregateSuffix(readOnlySchema.aggregateName);
          const out = render(service.template, buildTemplateData(readOnlySchema));

          expect(out).to.include(service.localPayloadParameter(suffix));
          expect(out, 'the public input cannot carry a readOnly column').to.not.include(
            service.publicInputParameter(suffix),
          );
        });
      });
    }
  });

  describe('an aggregate WITHOUT any readOnly property', () => {
    for (const service of WRITE_SERVICES) {
      it(`${service.label}: keeps the public @api/graphql input`, () => {
        withRegenerationFixture(({ plainSchema }) => {
          const suffix = aggregateSuffix(plainSchema.aggregateName);
          const out = render(service.template, buildTemplateData(plainSchema));

          expect(out).to.include(service.publicInputParameter(suffix));
          expect(out, 'no payload type exists for this aggregate').to.not.include(
            service.localPayloadParameter(suffix),
          );
        });
      });
    }
  });
});
