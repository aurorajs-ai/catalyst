import type {
  BusinessPartnerPortalInvoiceOcrInput,
  BusinessPartnerPortalInvoiceOcrResult,
} from './business-partner-portal-invoice-ocr.types.js';

// Abstract class doubling as the DI token; the concrete provider is bound in
// `@config/business-partner-portal`.
export abstract class BusinessPartnerPortalInvoiceOcrService {
  abstract analyze(
    input: BusinessPartnerPortalInvoiceOcrInput,
  ): Promise<BusinessPartnerPortalInvoiceOcrResult>;
}
