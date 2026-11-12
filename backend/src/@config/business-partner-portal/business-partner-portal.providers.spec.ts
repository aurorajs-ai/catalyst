import {
  BusinessPartnerPortalAnthropicExtractionStepTwoService,
  BusinessPartnerPortalAnthropicInvoiceOcrService,
} from '@app/business-partner-portal/anthropic/index.js';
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
  const snapshot = { apiKey: process.env[API_KEY_ENV_KEY] };

  const restore = (name: string, value: string | undefined): void => {
    if (value === undefined) {
      delete process.env[name];
    } else {
      process.env[name] = value;
    }
  };

  afterEach(() => {
    restore(API_KEY_ENV_KEY, snapshot.apiKey);
  });

  it('binds the OCR port by class to the Anthropic step 1 adapter', () => {
    const binding = findClassBinding(
      businessPartnerPortalProviderBindings,
      BusinessPartnerPortalInvoiceOcrService,
    );

    expect(binding.useClass).toBe(BusinessPartnerPortalAnthropicInvoiceOcrService);
  });

  it('constructs the step 1 adapter when the Anthropic key is set', () => {
    process.env[API_KEY_ENV_KEY] = 'sk-ant-fictitious-0000';
    const { useClass } = findClassBinding(
      businessPartnerPortalProviderBindings,
      BusinessPartnerPortalInvoiceOcrService,
    );

    expect(() => new useClass(fakeKeyValueConfig)).not.toThrow();
  });

  it('fails closed naming the Anthropic variable, and no value, when the key is missing', () => {
    delete process.env[API_KEY_ENV_KEY];
    const { useClass } = findClassBinding(
      businessPartnerPortalProviderBindings,
      BusinessPartnerPortalInvoiceOcrService,
    );

    expect(() => new useClass(fakeKeyValueConfig)).toThrow(API_KEY_ENV_KEY);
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
});
