/**
 * @aurora-catalyst-generated
 * @source cliter/business-partner-portal/tax-group.aurora.yaml
 */
import { BusinessPartnerPortalDrizzleTaxGroupRepository } from '@app/business-partner-portal/tax-group/infrastructure/drizzle/business-partner-portal-drizzle-tax-group.repository.js';
import { HandlerMeta, QueryStatement } from '@aurorajs.dev/core-back';
import { Injectable } from '@nestjs/common';

@Injectable()
export class BusinessPartnerPortalDeleteTaxGroupByIdService {
  constructor(private readonly repository: BusinessPartnerPortalDrizzleTaxGroupRepository) {}

  async main(id: string, constraint?: QueryStatement, handlerMeta?: HandlerMeta): Promise<void> {
    const taxGroup = await this.repository.findById(id, {
      constraint,
      handlerMeta,
    });

    await this.repository.deleteById(taxGroup.id, {
      deleteOptions: handlerMeta?.repositoryOptions,
      handlerMeta,
    });
  }
}
