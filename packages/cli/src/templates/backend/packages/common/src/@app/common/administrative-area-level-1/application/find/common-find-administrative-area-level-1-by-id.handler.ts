/**
 * @aurora-catalyst-generated
 * @source blueprint/common/administrative-area-level-1.module.yaml
 */
import { CommonAdministrativeAreaLevel1 } from '@api/graphql.js';
import { CommonFindAdministrativeAreaLevel1ByIdService } from '@app/common/administrative-area-level-1/application/find/common-find-administrative-area-level-1-by-id.service.js';
import { CommonAdministrativeAreaLevel1FieldSchema } from '@app/common/administrative-area-level-1/domain/index.js';
import {
  CoreAddI18nConstraintService,
  Format,
  HandlerMeta,
  QueryStatement,
} from '@aurorajs.dev/core-back';
import { Injectable, NotFoundException } from '@nestjs/common';

@Injectable()
export class CommonFindAdministrativeAreaLevel1ByIdHandler {
  constructor(
    private readonly findByIdService: CommonFindAdministrativeAreaLevel1ByIdService,
    private readonly coreAddI18nConstraintService: CoreAddI18nConstraintService,
  ) {}

  @Format(CommonAdministrativeAreaLevel1FieldSchema)
  async main(
    id: string,
    constraint?: QueryStatement,
    handlerMeta?: HandlerMeta,
  ): Promise<CommonAdministrativeAreaLevel1> {
    // read locale: no header required — an absent/unknown Content-Language falls
    // back server-side to APP_FALLBACK_LANG inside coreAddI18nConstraintService.add()
    // (and '*' selects every translation); an explicit header overrides the default.
    const contentLanguage = handlerMeta?.meta?.contentLanguage as string;

    if (constraint?.relations?.country) {
      constraint = await this.coreAddI18nConstraintService.add(
        constraint,
        'country.countryI18n',
        contentLanguage,
      );
    }

    const administrativeAreaLevel1 = await this.findByIdService.main(id, constraint, handlerMeta);

    if (!administrativeAreaLevel1) {
      throw new NotFoundException(`CommonAdministrativeAreaLevel1 with id: ${id}, not found`);
    }

    return administrativeAreaLevel1;
  }
}
