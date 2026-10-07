import { BusinessPartnerPortalFindPurchaseInvoiceHeaderByIdService } from '@app/business-partner-portal/purchase-invoice-header/application/find/business-partner-portal-find-purchase-invoice-header-by-id.service.js';
import { businessPartnerPortalPurchaseInvoiceHeaderTable as invoiceTable } from '@app/business-partner-portal/purchase-invoice-header/infrastructure/drizzle/business-partner-portal-drizzle-purchase-invoice-header.schema.js';
import {
  BUSINESS_PARTNER_PORTAL_PURCHASE_INVOICE_HEADER_ENTITY_TYPE,
  BUSINESS_PARTNER_PORTAL_PURCHASE_INVOICE_HEADER_STATE,
} from '@app/business-partner-portal/purchase-invoice-header/shared/services/business-partner-portal-purchase-invoice-header-state-machine.registration.js';
import { BusinessPartnerPortalPurchaseInvoiceHeaderStateMoverService } from '@app/business-partner-portal/purchase-invoice-header/shared/services/business-partner-portal-purchase-invoice-header-state-mover.service.js';
import { BusinessPartnerPortalNoticeNotificationService } from '@app/business-partner-portal/shared/services/business-partner-portal-notice-notification.service.js';
import { DRIZZLE_CONNECTION, type DrizzleDatabaseLike } from '@aurorajs.dev/core-back';
import {
  AUTOMATION_STATE_MACHINE_READER,
  type IAutomationStateMachineReader,
} from '@bridges/automation/state-machine/index.js';
import { Inject, Injectable } from '@nestjs/common';
import { sql, type SQL } from 'drizzle-orm';
import {
  BUSINESS_PARTNER_PORTAL_SUPPLIER_INVOICE_NUMBER_WHITESPACE,
  businessPartnerPortalSupplierInvoiceNumberKey,
} from './business-partner-portal-supplier-invoice-number-key.function.js';
import { businessPartnerPortalTinKeys } from './business-partner-portal-tin-keys.function.js';

const STATE = BUSINESS_PARTNER_PORTAL_PURCHASE_INVOICE_HEADER_STATE;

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

/**
 * Step three of the identification (PRD F7): an invoice that is still `EXTRACTED` after the verdict
 * and carries the same supplier tax id and supplier invoice number as an invoice received earlier goes to
 * `DUPLICATE`, and its legal entity is notified once the move has committed (`DUPLICATE_INVOICE`;
 * entering `DUPLICATE` sends no notice by itself). The decision is a COUNT, not a read of rows.
 *
 * Skipped when the check has nothing to compare (no tin or number after normalizing) and when a user
 * forced the invoice out of `DUPLICATE` (`isDuplicateForced`), otherwise forcing it would loop.
 *
 * @rule BR-BPP-PURCHASE-INVOICE-HEADER-009
 */
@Injectable()
export class BusinessPartnerPortalPurchaseInvoiceDuplicateService {
  constructor(
    @Inject(DRIZZLE_CONNECTION) private readonly db: DrizzleDatabaseLike,
    private readonly findInvoiceService: BusinessPartnerPortalFindPurchaseInvoiceHeaderByIdService,
    @Inject(AUTOMATION_STATE_MACHINE_READER)
    private readonly stateReader: IAutomationStateMachineReader,
    private readonly stateMover: BusinessPartnerPortalPurchaseInvoiceHeaderStateMoverService,
    private readonly noticeService: BusinessPartnerPortalNoticeNotificationService,
  ) {}

  async main(invoiceId: string): Promise<void> {
    const invoice = await this.findInvoiceService.main(invoiceId);

    if (invoice.isDuplicateForced) return;

    const numberKey = businessPartnerPortalSupplierInvoiceNumberKey(invoice.supplierInvoiceNumber);
    const tinKeys = businessPartnerPortalTinKeys(invoice.supplierTin);

    if (numberKey === '' || tinKeys.length === 0) return;

    const extracted = await this.stateReader.findStateByCode(
      BUSINESS_PARTNER_PORTAL_PURCHASE_INVOICE_HEADER_ENTITY_TYPE,
      STATE.EXTRACTED,
    );

    if (invoice.stateId !== extracted?.id) return;

    const duplicates = await this.db.$count(
      invoiceTable,
      duplicateFilter(invoice.rowId, tinKeys, numberKey),
    );

    if (duplicates === 0) return;

    await this.stateMover.moveTo(invoiceId, STATE.DUPLICATE);

    if (!invoice.legalEntityId) return;

    await this.noticeService.notify({
      legalEntityId: invoice.legalEntityId,
      noticeType: 'DUPLICATE_INVOICE',
      invoice: {
        invoiceNumber: invoice.invoiceNumber,
        supplierLegalName: invoice.supplierLegalName ?? null,
        supplierTin: invoice.supplierTin ?? null,
        invoiceDate: invoice.invoiceDate ?? null,
        totalAmount: invoice.totalAmount,
        currencyCode: invoice.currencyCode ?? null,
      },
    });
  }
}
