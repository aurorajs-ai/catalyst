import type { BusinessPartnerPortalExtractionStepTwoRequest } from '@app/business-partner-portal/shared/index.js';
import { readFileSync } from 'node:fs';

import { businessPartnerPortalAnthropicBuildStepTwoRequest } from './business-partner-portal-anthropic-build-step-two-request.function.js';

// The fixtures outlive this code: the agents that replace it compare against the same files.
const FIXTURES = new URL('../../../agents/testing/step-two/', import.meta.url);
const CASES = [
  'profile-all-fields',
  'profile-empty',
  'review-with-catalog',
  'review-without-catalog',
  'review-empty-catalog',
];

const read = (file: string) => JSON.parse(readFileSync(new URL(file, FIXTURES), 'utf8'));

interface Fixture extends Omit<BusinessPartnerPortalExtractionStepTwoRequest, 'document'> {
  model: string;
  document: { mediaType: string; contentBase64: string };
}

const toRequest = ({ model, document, ...request }: Fixture) =>
  businessPartnerPortalAnthropicBuildStepTwoRequest(
    {
      ...request,
      document: {
        content: Buffer.from(document.contentBase64, 'base64'),
        mediaType: document.mediaType,
      },
    },
    model,
  );

describe('businessPartnerPortalAnthropicBuildStepTwoRequest (snapshots)', () => {
  it.each(CASES)('builds the frozen request of %s, key order included', (name) => {
    const built = toRequest(read(`${name}.input.json`));

    // Serialized text, because toEqual ignores the key order the model answers in.
    expect(JSON.stringify(built, null, 2)).toBe(
      JSON.stringify(read(`${name}.request.json`), null, 2),
    );
  });
});
