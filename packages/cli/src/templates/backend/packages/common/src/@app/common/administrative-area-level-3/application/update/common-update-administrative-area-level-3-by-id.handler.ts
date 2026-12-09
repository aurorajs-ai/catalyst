/**
 * @aurora-catalyst-generated
 * @source blueprint/common/administrative-area-level-3.module.yaml
 */
import {
  CommonAdministrativeAreaLevel3,
  CommonUpdateAdministrativeAreaLevel3ByIdInput,
} from '@api/graphql.js';
import { CommonFindAdministrativeAreaLevel3ByIdService } from '@app/common/administrative-area-level-3/application/find/common-find-administrative-area-level-3-by-id.service.js';
import { CommonUpdateAdministrativeAreaLevel3ByIdService } from '@app/common/administrative-area-level-3/application/update/common-update-administrative-area-level-3-by-id.service.js';
import { CommonAdministrativeAreaLevel3FieldSchema } from '@app/common/administrative-area-level-3/domain/index.js';
import { ApplySchema, EmitEvent, HandlerMeta, Obj, QueryStatement } from '@aurorajs.dev/core-back';
import { Injectable, NotFoundException } from '@nestjs/common';
import { EventEmitter2 } from '@nestjs/event-emitter';

@Injectable()
export class CommonUpdateAdministrativeAreaLevel3ByIdHandler {
  constructor(
    private readonly eventEmitter: EventEmitter2,
    private readonly updateByIdService: CommonUpdateAdministrativeAreaLevel3ByIdService,
    private readonly findByIdService: CommonFindAdministrativeAreaLevel3ByIdService,
  ) {}

  @EmitEvent('common.administrativeAreaLevel3.updated')
  @ApplySchema({ schema: CommonAdministrativeAreaLevel3FieldSchema, operation: 'update' })
  async main(
    payload: CommonUpdateAdministrativeAreaLevel3ByIdInput,
    constraint?: QueryStatement,
    handlerMeta?: HandlerMeta,
  ): Promise<CommonAdministrativeAreaLevel3> {
    const administrativeAreaLevel3 = await this.findByIdService.main(
      payload.id,
      constraint,
      handlerMeta,
    );

    if (!administrativeAreaLevel3) {
      throw new NotFoundException(
        `CommonAdministrativeAreaLevel3 with id: ${payload.id}, not found`,
      );
    }

    // HR-PERSISTENCE-001: compute this delta with Obj.diffAtomic, never Obj.diff.
    // Obj.diff recurses into arrays/objects and would emit only the changed
    // fragment, which then overwrites the whole column on persist (silent
    // data loss, reproduced twice in production) — see
    // blueprint/harness-rules/persistence-integrity.md.
    const dataToUpdate = Obj.diffAtomic(payload, administrativeAreaLevel3);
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
