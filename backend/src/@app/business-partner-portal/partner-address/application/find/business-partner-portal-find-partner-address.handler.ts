/**
 * @aurora-catalyst-generated
 * @source blueprint/business-partner-portal/partner-address.module.yaml
 */
import { BusinessPartnerPortalPartnerAddress } from '@api/graphql.js';
import { BusinessPartnerPortalFindPartnerAddressService } from '@app/business-partner-portal/partner-address/application/find/business-partner-portal-find-partner-address.service.js';
import { BusinessPartnerPortalPartnerAddressFieldSchema } from '@app/business-partner-portal/partner-address/domain/index.js';
import {
  CoreAddI18nConstraintService,
  Format,
  HandlerMeta,
  QueryStatement,
} from '@aurorajs.dev/core-back';
import { Injectable, NotFoundException } from '@nestjs/common';

@Injectable()
export class BusinessPartnerPortalFindPartnerAddressHandler {
  constructor(
    private readonly findService: BusinessPartnerPortalFindPartnerAddressService,
    private readonly coreAddI18nConstraintService: CoreAddI18nConstraintService,
  ) {}

  @Format(BusinessPartnerPortalPartnerAddressFieldSchema)
  async main(
    queryStatement?: QueryStatement,
    constraint?: QueryStatement,
    handlerMeta?: HandlerMeta,
  ): Promise<BusinessPartnerPortalPartnerAddress> {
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

    const partnerAddress = await this.findService.main(queryStatement, constraint, handlerMeta);

    if (!partnerAddress) {
      throw new NotFoundException(`BusinessPartnerPortalPartnerAddress not found`);
    }

    return partnerAddress;
  }
}
