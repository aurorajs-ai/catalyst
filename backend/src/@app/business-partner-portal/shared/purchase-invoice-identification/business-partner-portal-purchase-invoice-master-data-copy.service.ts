import {
  BusinessPartnerPortalPartnerAddressTypeEnum,
  BusinessPartnerPortalPurchaseInvoiceTraceEventTypeEnum,
} from '@api/graphql.js';
import { BusinessPartnerPortalFindBusinessPartnerByIdService } from '@app/business-partner-portal/business-partner/application/find/business-partner-portal-find-business-partner-by-id.service.js';
import { BusinessPartnerPortalFindLegalEntityByIdService } from '@app/business-partner-portal/legal-entity/application/find/business-partner-portal-find-legal-entity-by-id.service.js';
import { BusinessPartnerPortalGetPartnerAddressesService } from '@app/business-partner-portal/partner-address/application/get/business-partner-portal-get-partner-addresses.service.js';
import { HandlerMeta, uuid } from '@aurorajs.dev/core-back';
import { Injectable } from '@nestjs/common';
import type { BusinessPartnerPortalPurchaseInvoiceIdentificationOrigin } from './business-partner-portal-purchase-invoice-identification.types.js';
import { businessPartnerPortalSelectBillingAddress } from './business-partner-portal-select-billing-address.function.js';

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

const SUPPLIER_ADDRESS_COLUMNS: readonly BusinessPartnerPortalSupplierAddressColumn[] = [
  'supplierAddressLine1',
  'supplierAddressLine2',
  'supplierCity',
  'supplierPostalCode',
  'supplierProvince',
  'supplierCountryCode',
];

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
    handlerMeta,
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
    /** The caller's meta: a caller inside a transaction passes it so every read joins that transaction. */
    handlerMeta?: HandlerMeta;
  }): Promise<
    BusinessPartnerPortalPurchaseInvoiceMasterDataCopy<BusinessPartnerPortalPurchaseInvoiceSupplierCopyChanges>
  > {
    const partner = await this.findBusinessPartnerByIdService.main(
      businessPartnerId,
      { relations: { tenant: true } },
      handlerMeta,
    );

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

    const address = await this.findBillingAddress(businessPartnerId, handlerMeta);

    if (address) {
      for (const column of SUPPLIER_ADDRESS_COLUMNS) {
        write(column, invoice[column], address[column]);
      }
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
  private async findBillingAddress(
    businessPartnerId: string,
    handlerMeta?: HandlerMeta,
  ): Promise<Required<BusinessPartnerPortalSupplierAddressValues> | undefined> {
    const addresses = await this.getPartnerAddressesService.main(
      {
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
      },
      undefined,
      handlerMeta,
    );
    const address = businessPartnerPortalSelectBillingAddress(addresses);

    if (!address) return undefined;

    // An empty master field becomes NULL; the province is the level-2 area, else the level-1 one.
    return {
      supplierAddressLine1: address.addressLine1 ?? null,
      supplierAddressLine2: address.addressLine2 ?? null,
      supplierCity: address.city ?? null,
      supplierPostalCode: address.postalCode ?? null,
      supplierProvince:
        address.administrativeAreaLevel2?.name ?? address.administrativeAreaLevel1?.name ?? null,
      supplierCountryCode: address.country?.iso3166Alpha2 ?? null,
    };
  }

  async legalEntity({
    invoice,
    legalEntityId,
    origin,
    accountId,
    handlerMeta,
  }: {
    invoice: {
      id: string;
      legalEntityLegalName?: string | null;
      legalEntityTin?: string | null;
    };
    legalEntityId: string;
    origin: BusinessPartnerPortalPurchaseInvoiceIdentificationOrigin;
    accountId: string | null;
    /** The caller's meta: a caller inside a transaction passes it so the read joins that transaction. */
    handlerMeta?: HandlerMeta;
  }): Promise<
    BusinessPartnerPortalPurchaseInvoiceMasterDataCopy<BusinessPartnerPortalPurchaseInvoiceLegalEntityCopyChanges>
  > {
    const legalEntity = await this.findLegalEntityByIdService.main(
      legalEntityId,
      undefined,
      handlerMeta,
    );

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
