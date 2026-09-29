import { BusinessPartnerPortalAzureInvoiceOcrService } from '@app/business-partner-portal/azure/index.js';
import { BusinessPartnerPortalInvoiceOcrService } from '@app/business-partner-portal/shared/index.js';
import { ClassProvider, Provider } from '@nestjs/common';

import { businessPartnerPortalProviderBindings } from './business-partner-portal.providers.js';

const ENDPOINT_ENV_KEY = 'AZURE_DOCUMENT_INTELLIGENCE_ENDPOINT';
const KEY_ENV_KEY = 'AZURE_DOCUMENT_INTELLIGENCE_KEY';

function findClassBinding(bindings: Provider[], token: unknown): ClassProvider {
  const binding = bindings.find(
    (candidate): candidate is ClassProvider =>
      typeof candidate === 'object' &&
      candidate !== null &&
      (candidate as ClassProvider).provide === token,
  );
  if (!binding) {
    throw new Error('No binding found for the requested token');
  }
  return binding;
}

describe('businessPartnerPortalProviderBindings', () => {
  const snapshot = { endpoint: process.env[ENDPOINT_ENV_KEY], key: process.env[KEY_ENV_KEY] };

  const restore = (name: string, value: string | undefined): void => {
    if (value === undefined) {
      delete process.env[name];
    } else {
      process.env[name] = value;
    }
  };

  afterEach(() => {
    restore(ENDPOINT_ENV_KEY, snapshot.endpoint);
    restore(KEY_ENV_KEY, snapshot.key);
  });

  it('binds the OCR port by class to the Azure adapter', () => {
    const binding = findClassBinding(
      businessPartnerPortalProviderBindings,
      BusinessPartnerPortalInvoiceOcrService,
    );

    expect(binding.useClass).toBe(BusinessPartnerPortalAzureInvoiceOcrService);
  });

  it('constructs the bound class when both variables are set', () => {
    process.env[ENDPOINT_ENV_KEY] = 'https://fictitious-ocr.example.invalid/';
    process.env[KEY_ENV_KEY] = 'fictitious-key-0000';
    const { useClass } = findClassBinding(
      businessPartnerPortalProviderBindings,
      BusinessPartnerPortalInvoiceOcrService,
    );

    expect(() => new useClass()).not.toThrow();
  });

  it('fails closed naming the key when it is missing', () => {
    process.env[ENDPOINT_ENV_KEY] = 'https://fictitious-ocr.example.invalid/';
    delete process.env[KEY_ENV_KEY];
    const { useClass } = findClassBinding(
      businessPartnerPortalProviderBindings,
      BusinessPartnerPortalInvoiceOcrService,
    );

    expect(() => new useClass()).toThrow(KEY_ENV_KEY);
  });
});
