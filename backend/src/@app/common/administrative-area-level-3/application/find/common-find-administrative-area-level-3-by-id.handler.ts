/**
 * @aurora-catalyst-generated
 * @source cliter/common/administrative-area-level-3.aurora.yaml
 */
import { CommonAdministrativeAreaLevel3 } from '@api/graphql.js';
import { CommonFindAdministrativeAreaLevel3ByIdService } from '@app/common/administrative-area-level-3/application/find/common-find-administrative-area-level-3-by-id.service.js';
import { CommonAdministrativeAreaLevel3FieldSchema } from '@app/common/administrative-area-level-3/domain/index.js';
import { Format, HandlerMeta, QueryStatement } from '@aurorajs.dev/core-back';
import { Injectable, NotFoundException } from '@nestjs/common';

@Injectable()
export class CommonFindAdministrativeAreaLevel3ByIdHandler {
  constructor(private readonly findByIdService: CommonFindAdministrativeAreaLevel3ByIdService) {}

  @Format(CommonAdministrativeAreaLevel3FieldSchema)
  async main(
    id: string,
    constraint?: QueryStatement,
    handlerMeta?: HandlerMeta,
  ): Promise<CommonAdministrativeAreaLevel3> {
    const administrativeAreaLevel3 = await this.findByIdService.main(id, constraint, handlerMeta);

    if (!administrativeAreaLevel3) {
      throw new NotFoundException(`CommonAdministrativeAreaLevel3 with id: ${id}, not found`);
    }

    return administrativeAreaLevel3;
  }
}
