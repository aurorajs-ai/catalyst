/**
 * @aurora-catalyst-generated
 * @source blueprint/sap-integration/sap-pull-source.module.yaml
 */
import {
  SapIntegrationSapPullSource,
  SapIntegrationUpdateSapPullSourceByIdInput,
} from '@api/graphql.js';
import { SapIntegrationFindSapPullSourceByIdService } from '@app/sap-integration/sap-pull-source/application/find/sap-integration-find-sap-pull-source-by-id.service.js';
import { SapIntegrationUpdateSapPullSourceByIdService } from '@app/sap-integration/sap-pull-source/application/update/sap-integration-update-sap-pull-source-by-id.service.js';
import { SapIntegrationSapPullSourceFieldSchema } from '@app/sap-integration/sap-pull-source/domain/index.js';
import { ApplySchema, EmitEvent, HandlerMeta, Obj, QueryStatement } from '@aurorajs.dev/core-back';
import { Injectable, NotFoundException } from '@nestjs/common';
import { EventEmitter2 } from '@nestjs/event-emitter';

@Injectable()
export class SapIntegrationUpdateSapPullSourceByIdHandler {
  constructor(
    private readonly eventEmitter: EventEmitter2,
    private readonly updateByIdService: SapIntegrationUpdateSapPullSourceByIdService,
    private readonly findByIdService: SapIntegrationFindSapPullSourceByIdService,
  ) {}

  @EmitEvent('sapIntegration.sapPullSource.updated')
  @ApplySchema({ schema: SapIntegrationSapPullSourceFieldSchema, operation: 'update' })
  async main(
    payload: SapIntegrationUpdateSapPullSourceByIdInput,
    constraint?: QueryStatement,
    handlerMeta?: HandlerMeta,
  ): Promise<SapIntegrationSapPullSource> {
    const sapPullSource = await this.findByIdService.main(payload.id, constraint, handlerMeta);

    if (!sapPullSource) {
      throw new NotFoundException(`SapIntegrationSapPullSource with id: ${payload.id}, not found`);
    }

    // HR-PERSISTENCE-001: compute this delta with Obj.diffAtomic, never Obj.diff.
    // Obj.diff recurses into arrays/objects and would emit only the changed
    // fragment, which then overwrites the whole column on persist (silent
    // data loss, reproduced twice in production) — see
    // blueprint/harness-rules/persistence-integrity.md.
    const dataToUpdate = Obj.diffAtomic(payload, sapPullSource);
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
