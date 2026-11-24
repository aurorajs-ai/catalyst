/**
 * @aurora-catalyst-generated
 * @source blueprint/common/administrative-area-level-1.module.yaml
 */
import {
  CommonAdministrativeAreaLevel1,
  CommonUpdateAdministrativeAreaLevel1ByIdInput,
} from '@api/graphql.js';
import { CommonFindAdministrativeAreaLevel1ByIdService } from '@app/common/administrative-area-level-1/application/find/common-find-administrative-area-level-1-by-id.service.js';
import { CommonUpdateAdministrativeAreaLevel1ByIdService } from '@app/common/administrative-area-level-1/application/update/common-update-administrative-area-level-1-by-id.service.js';
import { CommonAdministrativeAreaLevel1FieldSchema } from '@app/common/administrative-area-level-1/domain/index.js';
import { ApplySchema, EmitEvent, HandlerMeta, Obj, QueryStatement } from '@aurorajs.dev/core-back';
import { Injectable, NotFoundException } from '@nestjs/common';
import { EventEmitter2 } from '@nestjs/event-emitter';

@Injectable()
export class CommonUpdateAdministrativeAreaLevel1ByIdHandler {
  constructor(
    private readonly eventEmitter: EventEmitter2,
    private readonly updateByIdService: CommonUpdateAdministrativeAreaLevel1ByIdService,
    private readonly findByIdService: CommonFindAdministrativeAreaLevel1ByIdService,
  ) {}

  @EmitEvent('common.administrativeAreaLevel1.updated')
  @ApplySchema({ schema: CommonAdministrativeAreaLevel1FieldSchema, operation: 'update' })
  async main(
    payload: CommonUpdateAdministrativeAreaLevel1ByIdInput,
    constraint?: QueryStatement,
    handlerMeta?: HandlerMeta,
  ): Promise<CommonAdministrativeAreaLevel1> {
    const administrativeAreaLevel1 = await this.findByIdService.main(
      payload.id,
      constraint,
      handlerMeta,
    );

    if (!administrativeAreaLevel1) {
      throw new NotFoundException(
        `CommonAdministrativeAreaLevel1 with id: ${payload.id}, not found`,
      );
    }

    // HR-PERSISTENCE-001: compute this delta with Obj.diffAtomic, never Obj.diff.
    // Obj.diff recurses into arrays/objects and would emit only the changed
    // fragment, which then overwrites the whole column on persist (silent
    // data loss, reproduced twice in production) — see
    // blueprint/harness-rules/persistence-integrity.md.
    const dataToUpdate = Obj.diffAtomic(payload, administrativeAreaLevel1);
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
