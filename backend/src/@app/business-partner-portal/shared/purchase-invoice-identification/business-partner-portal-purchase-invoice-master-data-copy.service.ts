import {
  BusinessPartnerPortalPartnerAddressTypeEnum,
  BusinessPartnerPortalPurchaseInvoiceTraceEventTypeEnum,
} from '@api/graphql.js';
import { BusinessPartnerPortalFindBusinessPartnerByIdService } from '@app/business-partner-portal/business-partner/application/find/business-partner-portal-find-business-partner-by-id.service.js';
import { BusinessPartnerPortalFindLegalEntityByIdService } from '@app/business-partner-portal/legal-entity/application/find/business-partner-portal-find-legal-entity-by-id.service.js';
import { BusinessPartnerPortalGetPartnerAddressesService } from '@app/business-partner-portal/partner-address/application/get/business-partner-portal-get-partner-addresses.service.js';
import { uuid } from '@aurorajs.dev/core-back';
import { Injectable } from '@nestjs/common';
import type { BusinessPartnerPortalPurchaseInvoiceIdentificationOrigin } from './business-partner-portal-purchase-invoice-identification.types.js';

export interface BusinessPartnerPortalPurchaseInvoiceMasterDataCopyFieldChange {
  name: string;
  previous: string | null;
  next: string | null;
}

/** The six invoice columns the billing address of the supplier master is copied into. */
export type BusinessPartnerPortalSupplierAddressColumn =
  | 'supplierAddressLine1'
  | 'supplierAddressLine2'
  | 'supplierCity'
  | 'supplierPostalCode'
  | 'supplierProvince'
  | 'supplierCountryCode';

/** The value of each address column of the invoice; absent when the caller holds none. */
export type BusinessPartnerPortalSupplierAddressValues = {
  [K in BusinessPartnerPortalSupplierAddressColumn]?: string | null;
};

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

export type BusinessPartnerPortalPurchaseInvoiceSupplierCopyChanges =
  BusinessPartnerPortalSupplierAddressValues & {
    supplierLegalName?: string;
    supplierTin?: string;
    fiscalPositionId?: string;
  };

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
 * `changes` instead of written as NULL. The address is the exception: the active BILLING address of
 * the master (the primary one when there are several) is copied ENTIRELY, so an empty master field
 * empties the invoice field; without an active BILLING address the address is left as it is.
 *
 * @rule BR-BPP-PURCHASE-INVOICE-HEADER-063
 */
@Injectable()
export class BusinessPartnerPortalPurchaseInvoiceMasterDataCopyService {
  constructor(
    private readonly findBusinessPartnerByIdService: BusinessPartnerPortalFindBusinessPartnerByIdService,
    private readonly findLegalEntityByIdService: BusinessPartnerPortalFindLegalEntityByIdService,
    private readonly getPartnerAddressesService: BusinessPartnerPortalGetPartnerAddressesService,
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
    } & BusinessPartnerPortalSupplierAddressValues;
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
      next: string | null,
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

    const address = await this.findBillingAddress(businessPartnerId);

    if (address) {
      write('supplierAddressLine1', invoice.supplierAddressLine1, address.addressLine1 ?? null);
      write('supplierAddressLine2', invoice.supplierAddressLine2, address.addressLine2 ?? null);
      write('supplierCity', invoice.supplierCity, address.city ?? null);
      write('supplierPostalCode', invoice.supplierPostalCode, address.postalCode ?? null);
      write(
        'supplierProvince',
        invoice.supplierProvince,
        address.administrativeAreaLevel2?.name ?? address.administrativeAreaLevel1?.name ?? null,
      );
      write(
        'supplierCountryCode',
        invoice.supplierCountryCode,
        address.country?.iso3166Alpha2 ?? null,
      );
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

  /** The primary active BILLING address; of several, the first by creation order if none is primary. */
  private async findBillingAddress(businessPartnerId: string) {
    const addresses = await this.getPartnerAddressesService.main({
      where: {
        businessPartnerId: { eq: businessPartnerId },
        type: { eq: BusinessPartnerPortalPartnerAddressTypeEnum.BILLING },
        isActive: { eq: true },
      },
      relations: {
        country: true,
        administrativeAreaLevel1: true,
        administrativeAreaLevel2: true,
      },
      order: [{ field: 'rowId', dir: 'asc' }],
    });

    return addresses.find(({ isPrimary }) => isPrimary) ?? addresses[0];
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
