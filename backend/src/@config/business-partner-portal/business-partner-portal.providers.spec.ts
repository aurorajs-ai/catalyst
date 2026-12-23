import {
  BusinessPartnerPortalAgentExtractionStepTwoService,
  BusinessPartnerPortalAgentInvoiceOcrService,
} from '@app/business-partner-portal/agents/infrastructure/index.js';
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
  it.each([
    ['OCR', BusinessPartnerPortalInvoiceOcrService, BusinessPartnerPortalAgentInvoiceOcrService],
    [
      'step 2',
      BusinessPartnerPortalExtractionStepTwoService,
      BusinessPartnerPortalAgentExtractionStepTwoService,
    ],
  ])('binds the %s port by class to the agent adapter', (_port, token, adapter) => {
    expect(findClassBinding(businessPartnerPortalProviderBindings, token).useClass).toBe(adapter);
  });

  it('binds no Azure adapter', () => {
    const names = businessPartnerPortalProviderBindings.map((binding) =>
      typeof binding === 'object' && 'useClass' in binding ? binding.useClass.name : '',
    );

    expect(names.filter((name) => /azure/i.test(name))).toEqual([]);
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
