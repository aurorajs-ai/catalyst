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
import { Provider } from '@nestjs/common';

// Composition point: the ONLY file that binds the portal ports to a concrete provider. The
// choice is a project decision made here in code (no env read, no ternary); the BC core and
// `BusinessPartnerPortalModule` only spread the array.
// - OCR (step 1): Anthropic is the wired provider (the model comes from key-value), so its adapter
//   is constructed at boot and fails closed without `ANTHROPIC_API_KEY`, the same key as step 2.
// - Extraction step 2: Anthropic is the wired provider, so its adapter fails closed at boot without
//   `ANTHROPIC_API_KEY`. A project without step 2 binds `BusinessPartnerPortalExtractionStepTwoEmptyService`
//   (from `@app/business-partner-portal/shared/extraction-step-two/index.js`) instead and needs no key.
// - Purchase invoice sending: the product binds the empty adapter (a simulated send, no network, no
//   variables). An installation that sends to IAG7's BTP app removes that entry and spreads
//   `iag7BtpPurchaseInvoiceSenderBindings` (from `@bridges/iag7/purchase-invoice-sending/adapters/index.js`)
//   into this array: it binds `BUSINESS_PARTNER_PORTAL_PURCHASE_INVOICE_SENDER` to the BTP adapter and
//   fails the boot naming the missing `IAG7_BTP_*` variables. The product file never imports `iag7`.
// - Purchase invoice archiving: the product binds the empty adapter, which declares the archive
//   disabled (no job is enqueued, the invoice stays in the sent state, the legal entity screen offers
//   no connection test). An installation that archives to the file storage of each legal entity
//   removes that entry and spreads `iag7PurchaseInvoiceArchiverBindings` (from
//   `@bridges/iag7/purchase-invoice-archiving/adapters/index.js`) into this array: it binds
//   `BUSINESS_PARTNER_PORTAL_PURCHASE_INVOICE_ARCHIVER` to the IAG7 adapter, which writes through
//   the `tools` file storage the legal entity links. The product file never imports `iag7`.
// - Purchase invoice custom fields: an IAG7 installation spreads `iag7PurchaseInvoiceCustomFieldBindings`
//   (from `@bridges/iag7/purchase-invoice-custom-fields/adapters/index.js`) into this array to get the
//   agency code (header) and locator (line) definitions seeded at boot. The product file never imports
//   `iag7`.
export const businessPartnerPortalProviderBindings: Provider[] = [
  {
    provide: BusinessPartnerPortalInvoiceOcrService,
    useClass: BusinessPartnerPortalAnthropicInvoiceOcrService,
  },
  {
    provide: BusinessPartnerPortalExtractionStepTwoService,
    useClass: BusinessPartnerPortalAnthropicExtractionStepTwoService,
  },
  {
    provide: BUSINESS_PARTNER_PORTAL_PURCHASE_INVOICE_SENDER,
    useClass: BusinessPartnerPortalPurchaseInvoiceSenderEmptyService,
  },
  {
    provide: BUSINESS_PARTNER_PORTAL_PURCHASE_INVOICE_ARCHIVER,
    useClass: BusinessPartnerPortalPurchaseInvoiceArchiverEmptyService,
  },
];
