import { BusinessPartnerPortalPartnerAddressTypeEnum } from '@api/graphql.js';
import { BusinessPartnerPortalGetPartnerAddressesService } from '@app/business-partner-portal/partner-address/application/get/business-partner-portal-get-partner-addresses.service.js';
import { businessPartnerPortalSelectBillingAddress } from '@app/business-partner-portal/shared/purchase-invoice-identification/business-partner-portal-select-billing-address.function.js';
import { HandlerMeta } from '@aurorajs.dev/core-back';
import { Injectable } from '@nestjs/common';

/** The country and territory a supplier pays its taxes in. */
export interface BusinessPartnerPortalSupplierFiscalLocation {
  countryId: string;
  administrativeAreaLevel1Id: string | null;
}

/**
 * Where a supplier is fiscally located: its billing address in the partner master. An invoice
 * carries the taxes of that country, so it is the one the tax catalog is read for, never the
 * country of the legal entity that receives the invoice.
 *
 * @rule BR-BPP-PURCHASE-INVOICE-HEADER-079
 */
@Injectable()
export class BusinessPartnerPortalSupplierFiscalLocationService {
  constructor(
    private readonly getPartnerAddressesService: BusinessPartnerPortalGetPartnerAddressesService,
  ) {}

  /** `null` when the supplier has no active BILLING address. */
  async main(
    businessPartnerId: string,
    handlerMeta?: HandlerMeta,
  ): Promise<BusinessPartnerPortalSupplierFiscalLocation | null> {
    const addresses = await this.getPartnerAddressesService.main(
      {
        where: {
          businessPartnerId: { eq: businessPartnerId },
          type: { eq: BusinessPartnerPortalPartnerAddressTypeEnum.BILLING },
          isActive: { eq: true },
        },
        order: [{ field: 'rowId', dir: 'asc' }],
      },
      undefined,
      handlerMeta,
    );
    const address = businessPartnerPortalSelectBillingAddress(addresses);

    if (!address) return null;

    return {
      countryId: address.countryId,
      administrativeAreaLevel1Id: address.administrativeAreaLevel1Id ?? null,
    };
  }
}
