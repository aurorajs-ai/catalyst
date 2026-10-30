import { BusinessPartnerPortalSapSupplierProjectionService } from '@app/business-partner-portal/shared/sap-supplier-projection/index.js';
import { Handler } from '@aurora/modules/handler-registry/index.js';
import {
  SapEvent,
  SapEventProjector,
  SapFetchSpec,
} from '@bridges/sap-integration/sap-event/index.js';
import { Injectable, UnprocessableEntityException } from '@nestjs/common';

const BP_CREATED = 'sap.s4.beh.businesspartner.v1.BusinessPartner.Created.v1';
const BP_CHANGED = 'sap.s4.beh.businesspartner.v1.BusinessPartner.Changed.v1';
const BP_DELETED = 'sap.s4.beh.businesspartner.v1.BusinessPartner.Deleted.v1';

/**
 * Projects the SAP BusinessPartner events into the supplier master of the portal
 * (`business-partner`, its tenant, its legal entities and its address).
 *
 * The event path of the supplier projection; the delta pull reaches the same
 * `BusinessPartnerPortalSapSupplierProjectionService`, so both paths behave alike. Registered as a
 * provider of the business-partner-portal module: the handler registry finds it through `@Handler`,
 * no port token is needed.
 */
@Handler(BP_CREATED, BP_CHANGED, BP_DELETED)
@Injectable()
export class BusinessPartnerPortalBusinessPartnerProjectorAdapter implements SapEventProjector {
  readonly handles = [BP_CREATED, BP_CHANGED, BP_DELETED];

  constructor(private readonly projection: BusinessPartnerPortalSapSupplierProjectionService) {}

  fetchSpec(event: SapEvent): SapFetchSpec {
    const businessPartnerKey = event.data['BusinessPartner'];
    if (typeof businessPartnerKey !== 'string' && typeof businessPartnerKey !== 'number') {
      throw new UnprocessableEntityException(
        'SAP event is missing a string or number "BusinessPartner" key in its data payload.',
      );
    }

    return {
      service: 'API_BUSINESS_PARTNER',
      entitySet: 'A_BusinessPartner',
      key: { BusinessPartner: String(businessPartnerKey) },
      // What parseSapSupplier reads: the tax numbers, the address with its usages and the
      // company codes of the supplier.
      expand: [
        'to_BusinessPartnerTax',
        'to_BusinessPartnerAddress/to_AddressUsage',
        'to_Supplier/to_SupplierCompany',
      ],
      odataVersion: 'v2',
    };
  }

  async project(raw: unknown, _event: SapEvent): Promise<void> {
    await this.projection.project(raw);
  }

  async remove(key: string, _event: SapEvent): Promise<void> {
    await this.projection.deactivate(key);
  }
}
