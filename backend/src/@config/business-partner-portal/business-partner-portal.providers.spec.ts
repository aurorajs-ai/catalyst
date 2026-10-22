import { BusinessPartnerPortalAnthropicExtractionStepTwoService } from '@app/business-partner-portal/anthropic/index.js';
import { BusinessPartnerPortalAzureInvoiceOcrService } from '@app/business-partner-portal/azure/index.js';
import {
  BusinessPartnerPortalExtractionStepTwoService,
  BusinessPartnerPortalInvoiceOcrService,
} from '@app/business-partner-portal/shared/index.js';
import { BusinessPartnerPortalPurchaseInvoiceArchiverEmptyService } from '@app/business-partner-portal/shared/purchase-invoice-archiving/index.js';
import { BusinessPartnerPortalPurchaseInvoiceSenderEmptyService } from '@app/business-partner-portal/shared/purchase-invoice-sending/index.js';
import { BUSINESS_PARTNER_PORTAL_PURCHASE_INVOICE_ARCHIVER } from '@bridges/business-partner-portal/purchase-invoice-archiving/index.js';
import { BUSINESS_PARTNER_PORTAL_PURCHASE_INVOICE_SENDER } from '@bridges/business-partner-portal/purchase-invoice-sending/index.js';
import { ClassProvider, Provider } from '@nestjs/common';

import { businessPartnerPortalProviderBindings } from './business-partner-portal.providers.js';

// The installation-only `iag7` BC must stay out of the product graph: if anything the composition
// point imports reaches it, its factory runs and flips the flag. Mocking `@app/iag7/btp` alone also
// catches the `@bridges/iag7` adapter and bindings, which both import it; mocking the bridge barrel
// here is an import outside a composition root (HR-BARRELS-002-B).
const iag7 = vi.hoisted(() => ({ loaded: false }));
vi.mock('@app/iag7/btp/index.js', () => {
  iag7.loaded = true;
  return {};
});

const ENDPOINT_ENV_KEY = 'AZURE_DOCUMENT_INTELLIGENCE_ENDPOINT';
const KEY_ENV_KEY = 'AZURE_DOCUMENT_INTELLIGENCE_KEY';
const API_KEY_ENV_KEY = 'ANTHROPIC_API_KEY';
const fakeKeyValueConfig = { getKeyValue: vi.fn(), setKeyValue: vi.fn() };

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
  const snapshot = {
    endpoint: process.env[ENDPOINT_ENV_KEY],
    key: process.env[KEY_ENV_KEY],
    apiKey: process.env[API_KEY_ENV_KEY],
  };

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
    restore(API_KEY_ENV_KEY, snapshot.apiKey);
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

  it('binds the step 2 port by class to the Anthropic adapter', () => {
    const binding = findClassBinding(
      businessPartnerPortalProviderBindings,
      BusinessPartnerPortalExtractionStepTwoService,
    );

    expect(binding.useClass).toBe(BusinessPartnerPortalAnthropicExtractionStepTwoService);
  });

  it('constructs the step 2 adapter when the Anthropic key is set', () => {
    process.env[API_KEY_ENV_KEY] = 'sk-ant-fictitious-0000';
    const { useClass } = findClassBinding(
      businessPartnerPortalProviderBindings,
      BusinessPartnerPortalExtractionStepTwoService,
    );

    expect(() => new useClass(fakeKeyValueConfig)).not.toThrow();
  });

  it('fails closed naming the Anthropic variable, and no value, when the key is missing', () => {
    delete process.env[API_KEY_ENV_KEY];
    const { useClass } = findClassBinding(
      businessPartnerPortalProviderBindings,
      BusinessPartnerPortalExtractionStepTwoService,
    );

    expect(() => new useClass(fakeKeyValueConfig)).toThrow(API_KEY_ENV_KEY);
  });

  it('binds the send port by class to the empty adapter', () => {
    const binding = findClassBinding(
      businessPartnerPortalProviderBindings,
      BUSINESS_PARTNER_PORTAL_PURCHASE_INVOICE_SENDER,
    );

    expect(binding.useClass).toBe(BusinessPartnerPortalPurchaseInvoiceSenderEmptyService);
  });

  it('binds the archive port by class to the empty adapter, which declares the archive disabled', () => {
    const binding = findClassBinding(
      businessPartnerPortalProviderBindings,
      BUSINESS_PARTNER_PORTAL_PURCHASE_INVOICE_ARCHIVER,
    );

    expect(binding.useClass).toBe(BusinessPartnerPortalPurchaseInvoiceArchiverEmptyService);
    expect(new binding.useClass().isEnabled).toBe(false);
  });

  it('does not load any iag7 module by importing the composition point', () => {
    expect(iag7.loaded).toBe(false);
  });
});
