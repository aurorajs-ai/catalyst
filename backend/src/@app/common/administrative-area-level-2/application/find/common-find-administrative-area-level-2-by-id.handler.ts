/**
 * @aurora-catalyst-generated
 * @source blueprint/common/administrative-area-level-2.module.yaml
 */
import { CommonAdministrativeAreaLevel2 } from '@api/graphql.js';
import { CommonFindAdministrativeAreaLevel2ByIdService } from '@app/common/administrative-area-level-2/application/find/common-find-administrative-area-level-2-by-id.service.js';
import { CommonAdministrativeAreaLevel2FieldSchema } from '@app/common/administrative-area-level-2/domain/index.js';
import {
  CoreAddI18nConstraintService,
  Format,
  HandlerMeta,
  QueryStatement,
} from '@aurorajs.dev/core-back';
import { Injectable, NotFoundException } from '@nestjs/common';

@Injectable()
export class CommonFindAdministrativeAreaLevel2ByIdHandler {
  constructor(
    private readonly findByIdService: CommonFindAdministrativeAreaLevel2ByIdService,
    private readonly coreAddI18nConstraintService: CoreAddI18nConstraintService,
  ) {}

  @Format(CommonAdministrativeAreaLevel2FieldSchema)
  async main(
    id: string,
    constraint?: QueryStatement,
    handlerMeta?: HandlerMeta,
  ): Promise<CommonAdministrativeAreaLevel2> {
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

    const administrativeAreaLevel2 = await this.findByIdService.main(id, constraint, handlerMeta);

    if (!administrativeAreaLevel2) {
      throw new NotFoundException(`CommonAdministrativeAreaLevel2 with id: ${id}, not found`);
    }

    return administrativeAreaLevel2;
  }
}
