import type { BusinessPartnerPortalInvoiceOcrInput } from '@app/business-partner-portal/shared/index.js';
import { readFileSync } from 'node:fs';

import { businessPartnerPortalAnthropicBuildStepOneRequest } from './business-partner-portal-anthropic-build-step-one-request.function.js';

// The fixtures outlive this code: the agents that replace it compare against the same files.
const FIXTURES = new URL('../../../agents/testing/step-one/', import.meta.url);
const CASES = [
  'pdf-bare',
  'pdf-extra-fields',
  'image-legal-entity-tin',
  'image-extra-fields-and-tin',
];

const read = (file: string) => JSON.parse(readFileSync(new URL(file, FIXTURES), 'utf8'));

interface Fixture extends Omit<BusinessPartnerPortalInvoiceOcrInput, 'content' | 'mediaType'> {
  model: string;
  document: { mediaType: string; contentBase64: string };
}

const toRequest = ({ model, document, ...input }: Fixture) =>
  businessPartnerPortalAnthropicBuildStepOneRequest(
    {
      ...input,
      content: Buffer.from(document.contentBase64, 'base64'),
      mediaType: document.mediaType,
    },
    model,
  );

describe('businessPartnerPortalAnthropicBuildStepOneRequest (snapshots)', () => {
  it.each(CASES)('builds the frozen request of %s, key order included', (name) => {
    const built = toRequest(read(`${name}.input.json`));

    // Serialized text, because toEqual ignores the key order the model answers in.
    expect(JSON.stringify(built, null, 2)).toBe(
      JSON.stringify(read(`${name}.request.json`), null, 2),
    );
  });
});
