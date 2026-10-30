import { BusinessPartnerPortalPurchaseInvoiceTraceEventTypeEnum } from '@api/graphql.js';
import { BusinessPartnerPortalFindBusinessPartnerByIdService } from '@app/business-partner-portal/business-partner/application/find/business-partner-portal-find-business-partner-by-id.service.js';
import { BusinessPartnerPortalFindLegalEntityByIdService } from '@app/business-partner-portal/legal-entity/application/find/business-partner-portal-find-legal-entity-by-id.service.js';
import { uuid } from '@aurorajs.dev/core-back';
import { Injectable } from '@nestjs/common';
import type { BusinessPartnerPortalPurchaseInvoiceIdentificationOrigin } from './business-partner-portal-purchase-invoice-identification.types.js';

export interface BusinessPartnerPortalPurchaseInvoiceMasterDataCopyFieldChange {
  name: string;
  previous: string | null;
  next: string | null;
}

/** The trace line of one copy, ready for `CreatePurchaseInvoiceTraceService`. */
export interface BusinessPartnerPortalPurchaseInvoiceMasterDataCopyTrace {
  id: string;
  purchaseInvoiceHeaderId: string;
  eventType: BusinessPartnerPortalPurchaseInvoiceTraceEventTypeEnum;
  accountId: string | null;
  detail: {
    origin: BusinessPartnerPortalPurchaseInvoiceIdentificationOrigin;
    businessPartnerId?: string;
    legalEntityId?: string;
    fields: BusinessPartnerPortalPurchaseInvoiceMasterDataCopyFieldChange[];
  };
}

export interface BusinessPartnerPortalPurchaseInvoiceSupplierCopyChanges {
  supplierLegalName?: string;
  supplierTin?: string;
  fiscalPositionId?: string;
}

export interface BusinessPartnerPortalPurchaseInvoiceLegalEntityCopyChanges {
  legalEntityLegalName?: string;
  legalEntityTin?: string;
}

export interface BusinessPartnerPortalPurchaseInvoiceMasterDataCopy<TChanges> {
  changes: TChanges;
  trace: BusinessPartnerPortalPurchaseInvoiceMasterDataCopyTrace;
}

/**
 * The "volcado": the fiscal data a master record lends to an invoice when it is assigned. It only
 * RETURNS the values and the trace line; the caller persists both in its own transaction. Nothing
 * here listens to master changes, which is what keeps an assigned invoice frozen afterwards.
 *
 * A NULL master tin never erases the CIF the invoice already carries, so the field is left out of
 * `changes` instead of written as NULL. The supplier address is never touched: the OCR owns it.
 *
 * @rule BR-BPP-PURCHASE-INVOICE-HEADER-039
 */
@Injectable()
export class BusinessPartnerPortalPurchaseInvoiceMasterDataCopyService {
  constructor(
    private readonly findBusinessPartnerByIdService: BusinessPartnerPortalFindBusinessPartnerByIdService,
    private readonly findLegalEntityByIdService: BusinessPartnerPortalFindLegalEntityByIdService,
  ) {}

  async supplier({
    invoice,
    businessPartnerId,
    origin,
    accountId,
  }: {
    invoice: {
      id: string;
      supplierLegalName?: string | null;
      supplierTin?: string | null;
      fiscalPositionId?: string | null;
    };
    businessPartnerId: string;
    origin: BusinessPartnerPortalPurchaseInvoiceIdentificationOrigin;
    accountId: string | null;
  }): Promise<
    BusinessPartnerPortalPurchaseInvoiceMasterDataCopy<BusinessPartnerPortalPurchaseInvoiceSupplierCopyChanges>
  > {
    const partner = await this.findBusinessPartnerByIdService.main(businessPartnerId, {
      relations: { tenant: true },
    });

    const changes: BusinessPartnerPortalPurchaseInvoiceSupplierCopyChanges = {};
    const fields: BusinessPartnerPortalPurchaseInvoiceMasterDataCopyFieldChange[] = [];
    const write = (
      name: keyof BusinessPartnerPortalPurchaseInvoiceSupplierCopyChanges,
      previous: string | null | undefined,
      next: string,
    ): void => {
      changes[name] = next;
      fields.push({ name, previous: previous ?? null, next });
    };

    if (partner.tenant?.name) {
      write('supplierLegalName', invoice.supplierLegalName, partner.tenant.name);
    }
    if (partner.tin) {
      write('supplierTin', invoice.supplierTin, partner.tin);
    }
    if (!invoice.fiscalPositionId && partner.purchasesFiscalPositionId) {
      write('fiscalPositionId', invoice.fiscalPositionId, partner.purchasesFiscalPositionId);
    }

    return {
      changes,
      trace: {
        id: uuid(),
        purchaseInvoiceHeaderId: invoice.id,
        eventType: BusinessPartnerPortalPurchaseInvoiceTraceEventTypeEnum.SUPPLIER_DATA_COPIED,
        accountId,
        detail: { origin, businessPartnerId, fields },
      },
    };
  }

  async legalEntity({
    invoice,
    legalEntityId,
    origin,
    accountId,
  }: {
    invoice: {
      id: string;
      legalEntityLegalName?: string | null;
      legalEntityTin?: string | null;
    };
    legalEntityId: string;
    origin: BusinessPartnerPortalPurchaseInvoiceIdentificationOrigin;
    accountId: string | null;
  }): Promise<
    BusinessPartnerPortalPurchaseInvoiceMasterDataCopy<BusinessPartnerPortalPurchaseInvoiceLegalEntityCopyChanges>
  > {
    const legalEntity = await this.findLegalEntityByIdService.main(legalEntityId);

    const changes: BusinessPartnerPortalPurchaseInvoiceLegalEntityCopyChanges = {};
    const fields: BusinessPartnerPortalPurchaseInvoiceMasterDataCopyFieldChange[] = [];
    const write = (
      name: keyof BusinessPartnerPortalPurchaseInvoiceLegalEntityCopyChanges,
      previous: string | null | undefined,
      next: string,
    ): void => {
      changes[name] = next;
      fields.push({ name, previous: previous ?? null, next });
    };

    write(
      'legalEntityLegalName',
      invoice.legalEntityLegalName,
      legalEntity.legalName ?? legalEntity.name,
    );
    if (legalEntity.tin) {
      write('legalEntityTin', invoice.legalEntityTin, legalEntity.tin);
    }

    return {
      changes,
      trace: {
        id: uuid(),
        purchaseInvoiceHeaderId: invoice.id,
        eventType: BusinessPartnerPortalPurchaseInvoiceTraceEventTypeEnum.LEGAL_ENTITY_DATA_COPIED,
        accountId,
        detail: { origin, legalEntityId, fields },
      },
    };
  }
}
