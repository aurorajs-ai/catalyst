/**
 * @aurora-catalyst-generated
 * @source cliter/common/administrative-area-level-1.aurora.yaml
 */
import { CommonAdministrativeAreaLevel1 } from '@api/graphql.js';
import { CommonFindAdministrativeAreaLevel1Service } from '@app/common/administrative-area-level-1/application/find/common-find-administrative-area-level-1.service.js';
import { CommonAdministrativeAreaLevel1FieldSchema } from '@app/common/administrative-area-level-1/domain/index.js';
import { Format, HandlerMeta, QueryStatement } from '@aurorajs.dev/core-back';
import { Injectable, NotFoundException } from '@nestjs/common';

@Injectable()
export class CommonFindAdministrativeAreaLevel1Handler {
  constructor(private readonly findService: CommonFindAdministrativeAreaLevel1Service) {}

  @Format(CommonAdministrativeAreaLevel1FieldSchema)
  async main(
    queryStatement?: QueryStatement,
    constraint?: QueryStatement,
    handlerMeta?: HandlerMeta,
  ): Promise<CommonAdministrativeAreaLevel1> {
    const administrativeAreaLevel1 = await this.findService.main(
      queryStatement,
      constraint,
      handlerMeta,
    );

    if (!administrativeAreaLevel1) {
      throw new NotFoundException(`CommonAdministrativeAreaLevel1 not found`);
    }

    return administrativeAreaLevel1;
  }
}
