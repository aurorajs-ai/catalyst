/**
 * @aurora-catalyst-generated
 * @source blueprint/business-partner-portal/legal-entity-extraction-field.module.yaml
 */
import { BusinessPartnerPortalLegalEntityExtractionField } from '@api/graphql.js';
import { BusinessPartnerPortalDeleteLegalEntityExtractionFieldsService } from '@app/business-partner-portal/legal-entity-extraction-field/application/delete/business-partner-portal-delete-legal-entity-extraction-fields.service.js';
import { BusinessPartnerPortalGetLegalEntityExtractionFieldsService } from '@app/business-partner-portal/legal-entity-extraction-field/application/get/business-partner-portal-get-legal-entity-extraction-fields.service.js';
import { BusinessPartnerPortalLegalEntityExtractionFieldFieldSchema } from '@app/business-partner-portal/legal-entity-extraction-field/domain/index.js';
import { EmitEvent, Format, HandlerMeta, QueryStatement } from '@aurorajs.dev/core-back';
import { Injectable } from '@nestjs/common';
import { EventEmitter2 } from '@nestjs/event-emitter';

@Injectable()
export class BusinessPartnerPortalDeleteLegalEntityExtractionFieldsHandler {
  constructor(
    private readonly eventEmitter: EventEmitter2,
    private readonly deleteService: BusinessPartnerPortalDeleteLegalEntityExtractionFieldsService,
    private readonly getService: BusinessPartnerPortalGetLegalEntityExtractionFieldsService,
  ) {}

  @EmitEvent('businessPartnerPortal.legalEntityExtractionField.deleted')
  @Format(BusinessPartnerPortalLegalEntityExtractionFieldFieldSchema)
  async main(
    queryStatement?: QueryStatement,
    constraint?: QueryStatement,
    handlerMeta?: HandlerMeta,
  ): Promise<BusinessPartnerPortalLegalEntityExtractionField[]> {
    // The DELETE removes every row matching `where` and ignores `limit`, `offset`, `order` and
    // `aggregation`: the rows returned and emitted must be those same rows. The read keeps `where`
    // and `relations` only (`relations` loads children and never removes a parent row), and sets
    // each only when present: the Query DSL validator rejects a key holding `undefined`, and a
    // bulk delete without `where` must reach the repository's 400, not that validator's 500.
    const legalEntityExtractionFields = await this.getService.main(
      {
        ...(queryStatement?.where && { where: queryStatement.where }),
        ...(queryStatement?.relations && { relations: queryStatement.relations }),
      },
      {
        ...(constraint?.where && { where: constraint.where }),
        ...(constraint?.relations && { relations: constraint.relations }),
      },
      handlerMeta,
    );

    await this.deleteService.main(queryStatement, constraint, handlerMeta);

    return legalEntityExtractionFields;
  }
}
