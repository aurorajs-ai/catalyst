/**
 * @aurora-catalyst-generated
 * @source cliter/common/administrative-area-level-3.aurora.yaml
 */
import { CommonAdministrativeAreaLevel3 } from '@api/graphql.js';
import { CommonFindAdministrativeAreaLevel3Service } from '@app/common/administrative-area-level-3/application/find/common-find-administrative-area-level-3.service.js';
import { CommonAdministrativeAreaLevel3FieldSchema } from '@app/common/administrative-area-level-3/domain/index.js';
import { Format, HandlerMeta, QueryStatement } from '@aurorajs.dev/core-back';
import { Injectable, NotFoundException } from '@nestjs/common';

@Injectable()
export class CommonFindAdministrativeAreaLevel3Handler {
  constructor(private readonly findService: CommonFindAdministrativeAreaLevel3Service) {}

  @Format(CommonAdministrativeAreaLevel3FieldSchema)
  async main(
    queryStatement?: QueryStatement,
    constraint?: QueryStatement,
    handlerMeta?: HandlerMeta,
  ): Promise<CommonAdministrativeAreaLevel3> {
    const administrativeAreaLevel3 = await this.findService.main(
      queryStatement,
      constraint,
      handlerMeta,
    );

    if (!administrativeAreaLevel3) {
      throw new NotFoundException(`CommonAdministrativeAreaLevel3 not found`);
    }

    return administrativeAreaLevel3;
  }
}
