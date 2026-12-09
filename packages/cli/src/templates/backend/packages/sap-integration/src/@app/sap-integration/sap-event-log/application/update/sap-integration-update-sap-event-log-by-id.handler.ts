/**
 * @aurora-catalyst-generated
 * @source blueprint/sap-integration/sap-event-log.module.yaml
 */
import {
  SapIntegrationSapEventLog,
  SapIntegrationUpdateSapEventLogByIdInput,
} from '@api/graphql.js';
import { SapIntegrationFindSapEventLogByIdService } from '@app/sap-integration/sap-event-log/application/find/sap-integration-find-sap-event-log-by-id.service.js';
import { SapIntegrationUpdateSapEventLogByIdService } from '@app/sap-integration/sap-event-log/application/update/sap-integration-update-sap-event-log-by-id.service.js';
import { SapIntegrationSapEventLogFieldSchema } from '@app/sap-integration/sap-event-log/domain/index.js';
import { ApplySchema, EmitEvent, HandlerMeta, Obj, QueryStatement } from '@aurorajs.dev/core-back';
import { Injectable, NotFoundException } from '@nestjs/common';
import { EventEmitter2 } from '@nestjs/event-emitter';

@Injectable()
export class SapIntegrationUpdateSapEventLogByIdHandler {
  constructor(
    private readonly eventEmitter: EventEmitter2,
    private readonly updateByIdService: SapIntegrationUpdateSapEventLogByIdService,
    private readonly findByIdService: SapIntegrationFindSapEventLogByIdService,
  ) {}

  @EmitEvent('sapIntegration.sapEventLog.updated')
  @ApplySchema({ schema: SapIntegrationSapEventLogFieldSchema, operation: 'update' })
  async main(
    payload: SapIntegrationUpdateSapEventLogByIdInput,
    constraint?: QueryStatement,
    handlerMeta?: HandlerMeta,
  ): Promise<SapIntegrationSapEventLog> {
    const sapEventLog = await this.findByIdService.main(payload.id, constraint, handlerMeta);

    if (!sapEventLog) {
      throw new NotFoundException(`SapIntegrationSapEventLog with id: ${payload.id}, not found`);
    }

    // HR-PERSISTENCE-001: compute this delta with Obj.diffAtomic, never Obj.diff.
    // Obj.diff recurses into arrays/objects and would emit only the changed
    // fragment, which then overwrites the whole column on persist (silent
    // data loss, reproduced twice in production) — see
    // blueprint/harness-rules/persistence-integrity.md.
    const dataToUpdate = Obj.diffAtomic(payload, sapEventLog);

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
