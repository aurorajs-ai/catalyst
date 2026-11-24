/**
 * @aurora-catalyst-generated
 * @source blueprint/common/administrative-area-level-3.module.yaml
 */
import { CommonAdministrativeAreaLevel3 } from '@api/graphql.js';
import { CommonDeleteAdministrativeAreaLevel3ByIdService } from '@app/common/administrative-area-level-3/application/delete/common-delete-administrative-area-level-3-by-id.service.js';
import { CommonFindAdministrativeAreaLevel3ByIdService } from '@app/common/administrative-area-level-3/application/find/common-find-administrative-area-level-3-by-id.service.js';
import { CommonAdministrativeAreaLevel3FieldSchema } from '@app/common/administrative-area-level-3/domain/index.js';
import { EmitEvent, Format, HandlerMeta, QueryStatement } from '@aurorajs.dev/core-back';
import { Injectable, NotFoundException } from '@nestjs/common';
import { EventEmitter2 } from '@nestjs/event-emitter';

@Injectable()
export class CommonDeleteAdministrativeAreaLevel3ByIdHandler {
  constructor(
    private readonly eventEmitter: EventEmitter2,
    private readonly deleteByIdService: CommonDeleteAdministrativeAreaLevel3ByIdService,
    private readonly findByIdService: CommonFindAdministrativeAreaLevel3ByIdService,
  ) {}

  @EmitEvent('common.administrativeAreaLevel3.deleted')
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

    await this.deleteByIdService.main(id, constraint, handlerMeta);

    return administrativeAreaLevel3;
  }
}
