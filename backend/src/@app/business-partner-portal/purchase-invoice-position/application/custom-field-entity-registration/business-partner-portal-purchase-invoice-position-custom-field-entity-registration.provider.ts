/**
 * @aurora-catalyst-generated
 * @source blueprint/business-partner-portal/purchase-invoice-position.module.yaml
 *
 * Registers this module's `aggregateName` in `tools`' custom-field entity registry at boot, so it
 * appears in the group's `entity_types` selector with no hand-written seeder, and hands `tools` the
 * module's value repository, through which the custom-field value store reads and writes this
 * entity's values. `register` is idempotent and NEVER overwrites `isActive` (an operator's
 * deactivation survives every reboot).
 */
import { WithSystemContext } from '@aurorajs.dev/core-back';
import {
  IToolsCustomFieldEntityRegistrar,
  TOOLS_CUSTOM_FIELD_ENTITY_REGISTRAR,
} from '@bridges/tools/custom-field-entity/index.js';
import { Inject, Injectable, type OnApplicationBootstrap } from '@nestjs/common';
import { BusinessPartnerPortalDrizzlePurchaseInvoicePositionCustomFieldValueRepository } from '../../infrastructure/drizzle/business-partner-portal-drizzle-purchase-invoice-position-custom-field-value.repository.js';

@Injectable()
export class BusinessPartnerPortalPurchaseInvoicePositionCustomFieldEntityRegistrationProvider implements OnApplicationBootstrap {
  constructor(
    @Inject(TOOLS_CUSTOM_FIELD_ENTITY_REGISTRAR)
    private readonly entityRegistrar: IToolsCustomFieldEntityRegistrar,
    private readonly valueRepository: BusinessPartnerPortalDrizzlePurchaseInvoicePositionCustomFieldValueRepository,
  ) {}

  @WithSystemContext('business-partner-portal.seeder')
  async onApplicationBootstrap(): Promise<void> {
    await this.entityRegistrar.register(
      'BusinessPartnerPortalPurchaseInvoicePosition',
      'Purchase Invoice Position',
      this.valueRepository,
    );
  }
}
