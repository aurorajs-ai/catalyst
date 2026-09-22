/**
 * @aurora-catalyst-generated
 * @source cliter/common/administrative-area-level-2.aurora.yaml
 */
import { CommonAdministrativeAreaLevel2 } from '@api/graphql.js';
import { CommonFindAdministrativeAreaLevel2ByIdService } from '@app/common/administrative-area-level-2/application/find/common-find-administrative-area-level-2-by-id.service.js';
import { CommonAdministrativeAreaLevel2FieldSchema } from '@app/common/administrative-area-level-2/domain/index.js';
import { Format, HandlerMeta, QueryStatement } from '@aurorajs.dev/core-back';
import { Injectable, NotFoundException } from '@nestjs/common';

@Injectable()
export class CommonFindAdministrativeAreaLevel2ByIdHandler {
  constructor(private readonly findByIdService: CommonFindAdministrativeAreaLevel2ByIdService) {}

  @Format(CommonAdministrativeAreaLevel2FieldSchema)
  async main(
    id: string,
    constraint?: QueryStatement,
    handlerMeta?: HandlerMeta,
  ): Promise<CommonAdministrativeAreaLevel2> {
    const administrativeAreaLevel2 = await this.findByIdService.main(id, constraint, handlerMeta);

    if (!administrativeAreaLevel2) {
      throw new NotFoundException(`CommonAdministrativeAreaLevel2 with id: ${id}, not found`);
    }

    return administrativeAreaLevel2;
  }
}
