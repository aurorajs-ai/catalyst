/**
 * @aurora-catalyst-generated
 * @source blueprint/common/administrative-area-level-2.module.yaml
 */
import {
  CommonAdministrativeAreaLevel2,
  CommonUpdateAdministrativeAreaLevel2ByIdInput,
} from '@api/graphql.js';
import { CommonFindAdministrativeAreaLevel2ByIdService } from '@app/common/administrative-area-level-2/application/find/common-find-administrative-area-level-2-by-id.service.js';
import { CommonUpdateAdministrativeAreaLevel2ByIdService } from '@app/common/administrative-area-level-2/application/update/common-update-administrative-area-level-2-by-id.service.js';
import { CommonAdministrativeAreaLevel2FieldSchema } from '@app/common/administrative-area-level-2/domain/index.js';
import { ApplySchema, EmitEvent, HandlerMeta, Obj, QueryStatement } from '@aurorajs.dev/core-back';
import { Injectable, NotFoundException } from '@nestjs/common';
import { EventEmitter2 } from '@nestjs/event-emitter';

@Injectable()
export class CommonUpdateAdministrativeAreaLevel2ByIdHandler {
  constructor(
    private readonly eventEmitter: EventEmitter2,
    private readonly updateByIdService: CommonUpdateAdministrativeAreaLevel2ByIdService,
    private readonly findByIdService: CommonFindAdministrativeAreaLevel2ByIdService,
  ) {}

  @EmitEvent('common.administrativeAreaLevel2.updated')
  @ApplySchema({ schema: CommonAdministrativeAreaLevel2FieldSchema, operation: 'update' })
  async main(
    payload: CommonUpdateAdministrativeAreaLevel2ByIdInput,
    constraint?: QueryStatement,
    handlerMeta?: HandlerMeta,
  ): Promise<CommonAdministrativeAreaLevel2> {
    const administrativeAreaLevel2 = await this.findByIdService.main(
      payload.id,
      constraint,
      handlerMeta,
    );

    if (!administrativeAreaLevel2) {
      throw new NotFoundException(
        `CommonAdministrativeAreaLevel2 with id: ${payload.id}, not found`,
      );
    }

    // HR-PERSISTENCE-001: compute this delta with Obj.diffAtomic, never Obj.diff.
    // Obj.diff recurses into arrays/objects and would emit only the changed
    // fragment, which then overwrites the whole column on persist (silent
    // data loss, reproduced twice in production) — see
    // blueprint/harness-rules/persistence-integrity.md.
    const dataToUpdate = Obj.diffAtomic(payload, administrativeAreaLevel2);
    await this.updateByIdService.main(
      {
        ...dataToUpdate,
        id: payload.id,
      },
      constraint,
      handlerMeta,
    );

    return await this.findByIdService.main(payload.id, constraint, handlerMeta);
  }
}
