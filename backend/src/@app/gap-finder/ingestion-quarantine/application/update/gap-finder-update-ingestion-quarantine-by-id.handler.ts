/**
 * @aurora-catalyst-generated
 * @source cliter/gap-finder/ingestion-quarantine.aurora.yaml
 */
import {
  GapFinderIngestionQuarantine,
  GapFinderUpdateIngestionQuarantineByIdInput,
} from '@api/graphql';
import {
  GapFinderFindIngestionQuarantineByIdService,
  GapFinderUpdateIngestionQuarantineByIdService,
} from '@app/gap-finder/ingestion-quarantine';
import { GapFinderIngestionQuarantineFieldSchema } from '@app/gap-finder/ingestion-quarantine/domain';
import { ApplySchema, EmitEvent, HandlerMeta, Obj, QueryStatement } from '@aurorajs.dev/core-back';
import { Injectable, NotFoundException } from '@nestjs/common';
import { EventEmitter2 } from '@nestjs/event-emitter';

@Injectable()
export class GapFinderUpdateIngestionQuarantineByIdHandler {
  constructor(
    private readonly eventEmitter: EventEmitter2,
    private readonly updateByIdService: GapFinderUpdateIngestionQuarantineByIdService,
    private readonly findByIdService: GapFinderFindIngestionQuarantineByIdService,
  ) {}

  @EmitEvent('gapFinder.ingestionQuarantine.updated')
  @ApplySchema(GapFinderIngestionQuarantineFieldSchema)
  async main(
    payload: GapFinderUpdateIngestionQuarantineByIdInput,
    constraint?: QueryStatement,
    handlerMeta?: HandlerMeta,
  ): Promise<GapFinderIngestionQuarantine> {
    const ingestionQuarantine = await this.findByIdService.main(
      payload.id,
      constraint,
      handlerMeta,
    );

    if (!ingestionQuarantine) {
      throw new NotFoundException(`GapFinderIngestionQuarantine with id: ${payload.id}, not found`);
    }

    // HR-PERSISTENCE-001: compute this delta with Obj.diffAtomic, never Obj.diff.
    // Obj.diff recurses into arrays/objects and would emit only the changed
    // fragment, which then overwrites the whole column on persist (silent
    // data loss, reproduced twice in production) — see
    // cliter/harness-rules/persistence-integrity.md.
    const dataToUpdate = Obj.diffAtomic(payload, ingestionQuarantine);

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
