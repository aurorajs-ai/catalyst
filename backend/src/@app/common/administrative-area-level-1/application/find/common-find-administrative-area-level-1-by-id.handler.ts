/**
 * @aurora-catalyst-generated
 * @source cliter/common/administrative-area-level-1.aurora.yaml
 */
import { CommonAdministrativeAreaLevel1 } from '@api/graphql.js';
import { CommonFindAdministrativeAreaLevel1ByIdService } from '@app/common/administrative-area-level-1/application/find/common-find-administrative-area-level-1-by-id.service.js';
import { CommonAdministrativeAreaLevel1FieldSchema } from '@app/common/administrative-area-level-1/domain/index.js';
import { Format, HandlerMeta, QueryStatement } from '@aurorajs.dev/core-back';
import { Injectable, NotFoundException } from '@nestjs/common';

@Injectable()
export class CommonFindAdministrativeAreaLevel1ByIdHandler {
  constructor(private readonly findByIdService: CommonFindAdministrativeAreaLevel1ByIdService) {}

  @Format(CommonAdministrativeAreaLevel1FieldSchema)
  async main(
    id: string,
    constraint?: QueryStatement,
    handlerMeta?: HandlerMeta,
  ): Promise<CommonAdministrativeAreaLevel1> {
    const administrativeAreaLevel1 = await this.findByIdService.main(id, constraint, handlerMeta);

    if (!administrativeAreaLevel1) {
      throw new NotFoundException(`CommonAdministrativeAreaLevel1 with id: ${id}, not found`);
    }

    return administrativeAreaLevel1;
  }
}
