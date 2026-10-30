import { BusinessPartnerPortalFindPurchaseInvoiceHeaderByIdService } from '@app/business-partner-portal/purchase-invoice-header/application/find/business-partner-portal-find-purchase-invoice-header-by-id.service.js';
import { businessPartnerPortalPurchaseInvoiceHeaderTable as invoiceTable } from '@app/business-partner-portal/purchase-invoice-header/infrastructure/drizzle/business-partner-portal-drizzle-purchase-invoice-header.schema.js';
import type { BusinessPartnerPortalPurchaseInvoiceIssueChange } from '@app/business-partner-portal/purchase-invoice-header/shared/functions/business-partner-portal-apply-purchase-invoice-issue-changes.function.js';
import { BUSINESS_PARTNER_PORTAL_PURCHASE_INVOICE_HEADER_ISSUE as ISSUE } from '@app/business-partner-portal/purchase-invoice-header/shared/services/business-partner-portal-purchase-invoice-header-issue.types.js';
import { DRIZZLE_CONNECTION, type DrizzleDatabaseLike } from '@aurorajs.dev/core-back';
import { Inject, Injectable } from '@nestjs/common';
import { sql, type SQL } from 'drizzle-orm';
import {
  BUSINESS_PARTNER_PORTAL_SUPPLIER_INVOICE_NUMBER_WHITESPACE,
  businessPartnerPortalSupplierInvoiceNumberKey,
} from './business-partner-portal-supplier-invoice-number-key.function.js';
import { businessPartnerPortalTinKeys } from './business-partner-portal-tin-keys.function.js';

/**
 * Filter of the duplicate count: invoices received BEFORE this one (`rowId` below `invoiceRowId`;
 * the identity column grows in insertion order, so the original is never flagged because of a later
 * copy, and `<` already excludes the invoice itself) whose supplier tin shares a key with
 * `tinKeys` and whose supplier invoice number equals `numberKey` once normalized the same way. The
 * Query DSL cannot compare a normalized column, hence SQL. The stored tin's own keys are its
 * normalized value plus that value without a two-letter country prefix, exactly what
 * `businessPartnerPortalTinKeys` computes, so "shares a key" is written without materializing them.
 */
function duplicateFilter(invoiceRowId: number, tinKeys: string[], numberKey: string): SQL {
  const storedTin = sql`regexp_replace(upper(${invoiceTable.supplierTin}), '[^A-Z0-9]', '', 'g')`;
  const keys = sql.join(
    tinKeys.map((key) => sql`${key}`),
    sql`, `,
  );

  return sql`${invoiceTable.rowId} < ${invoiceRowId}
    and regexp_replace(upper(${invoiceTable.supplierInvoiceNumber}), ${BUSINESS_PARTNER_PORTAL_SUPPLIER_INVOICE_NUMBER_WHITESPACE}, '', 'g') = ${numberKey}
    and (${storedTin} in (${keys}) or (${storedTin} ~ '^[A-Z]{2}' and substr(${storedTin}, 3) in (${keys})))`;
}

const FOUND: BusinessPartnerPortalPurchaseInvoiceIssueChange = {
  set: [ISSUE.DUPLICATED],
  clear: [],
};
const NOT_FOUND: BusinessPartnerPortalPurchaseInvoiceIssueChange = {
  set: [],
  clear: [ISSUE.DUPLICATED],
};

/**
 * The duplicate check of `PROCESSING` (PRD F7): an invoice that carries the same supplier tax id
 * and supplier invoice number as an invoice received earlier holds `DUPLICATED`; otherwise the
 * check clears it. It owns that issue, moves nothing and sends no notice: `PROCESSING` moves the
 * invoice to review and entering it notifies. The decision is a COUNT, not a read of rows.
 *
 * It finds nothing to compare (no tin or number after normalizing) and clears the issue when a
 * user accepted the duplicate (`isDuplicateForced`): the accepted copy is not checked again.
 *
 * @rule BR-BPP-PURCHASE-INVOICE-HEADER-042
 */
@Injectable()
export class BusinessPartnerPortalPurchaseInvoiceDuplicateService {
  constructor(
    @Inject(DRIZZLE_CONNECTION) private readonly db: DrizzleDatabaseLike,
    private readonly findInvoiceService: BusinessPartnerPortalFindPurchaseInvoiceHeaderByIdService,
  ) {}

  async main(invoiceId: string): Promise<BusinessPartnerPortalPurchaseInvoiceIssueChange> {
    const invoice = await this.findInvoiceService.main(invoiceId);

    if (invoice.isDuplicateForced) return NOT_FOUND;

    const numberKey = businessPartnerPortalSupplierInvoiceNumberKey(invoice.supplierInvoiceNumber);
    const tinKeys = businessPartnerPortalTinKeys(invoice.supplierTin);

    if (numberKey === '' || tinKeys.length === 0) return NOT_FOUND;

    const duplicates = await this.db.$count(
      invoiceTable,
      duplicateFilter(invoice.rowId, tinKeys, numberKey),
    );

    return duplicates > 0 ? FOUND : NOT_FOUND;
  }
}
