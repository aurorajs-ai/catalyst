/**
 * @aurora-catalyst-generated
 * @source blueprint/business-partner-portal/legal-entity.module.yaml
 */
import { BusinessPartnerPortalLegalEntity } from '@api/graphql.js';
import { BusinessPartnerPortalFindLegalEntityService } from '@app/business-partner-portal/legal-entity/application/find/business-partner-portal-find-legal-entity.service.js';
import { BusinessPartnerPortalLegalEntityFieldSchema } from '@app/business-partner-portal/legal-entity/domain/index.js';
import {
  CoreAddI18nConstraintService,
  Format,
  HandlerMeta,
  QueryStatement,
} from '@aurorajs.dev/core-back';
import { Injectable, NotFoundException } from '@nestjs/common';

@Injectable()
export class BusinessPartnerPortalFindLegalEntityHandler {
  constructor(
    private readonly findService: BusinessPartnerPortalFindLegalEntityService,
    private readonly coreAddI18nConstraintService: CoreAddI18nConstraintService,
  ) {}

  @Format(BusinessPartnerPortalLegalEntityFieldSchema)
  async main(
    queryStatement?: QueryStatement,
    constraint?: QueryStatement,
    handlerMeta?: HandlerMeta,
  ): Promise<BusinessPartnerPortalLegalEntity> {
    // read locale: no header required — an absent/unknown Content-Language falls
    // back server-side to APP_FALLBACK_LANG inside coreAddI18nConstraintService.add()
    // (and '*' selects every translation); an explicit header overrides the default.
    const contentLanguage = handlerMeta?.meta?.contentLanguage as string;

    if (queryStatement?.relations?.country || constraint?.relations?.country) {
      constraint = await this.coreAddI18nConstraintService.add(
        constraint,
        'country.countryI18n',
        contentLanguage,
      );
    }

    ({ queryStatement, constraint } =
      await this.coreAddI18nConstraintService.rewriteI18nFieldReferences(
        { queryStatement, constraint },
        'country.countryI18n',
        [
          'name',
          'slug',
          'administrativeAreaLevel1',
          'administrativeAreaLevel2',
          'administrativeAreaLevel3',
        ],
        contentLanguage,
      ));

    const legalEntity = await this.findService.main(queryStatement, constraint, handlerMeta);

    if (!legalEntity) {
      throw new NotFoundException(`BusinessPartnerPortalLegalEntity not found`);
    }

    return legalEntity;
  }
}
