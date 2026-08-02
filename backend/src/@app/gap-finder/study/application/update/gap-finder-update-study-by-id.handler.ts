/**
 * @aurora-catalyst-generated
 * @source cliter/gap-finder/study.aurora.yaml
 */
import { GapFinderStudy, GapFinderUpdateStudyByIdInput } from '@api/graphql';
import {
  GapFinderFindStudyByIdService,
  GapFinderUpdateStudyByIdService,
} from '@app/gap-finder/study';
import { GapFinderStudyFieldSchema } from '@app/gap-finder/study/domain';
import { ApplySchema, EmitEvent, HandlerMeta, Obj, QueryStatement } from '@aurorajs.dev/core-back';
import { Injectable, NotFoundException } from '@nestjs/common';
import { EventEmitter2 } from '@nestjs/event-emitter';

@Injectable()
export class GapFinderUpdateStudyByIdHandler {
  constructor(
    private readonly eventEmitter: EventEmitter2,
    private readonly updateByIdService: GapFinderUpdateStudyByIdService,
    private readonly findByIdService: GapFinderFindStudyByIdService,
  ) {}

  @EmitEvent('gapFinder.study.updated')
  @ApplySchema(GapFinderStudyFieldSchema)
  async main(
    payload: GapFinderUpdateStudyByIdInput,
    constraint?: QueryStatement,
    handlerMeta?: HandlerMeta,
  ): Promise<GapFinderStudy> {
    const study = await this.findByIdService.main(payload.id, constraint, handlerMeta);

    if (!study) {
      throw new NotFoundException(`GapFinderStudy with id: ${payload.id}, not found`);
    }

    // HR-PERSISTENCE-001: compute this delta with Obj.diffAtomic, never Obj.diff.
    // Obj.diff recurses into arrays/objects and would emit only the changed
    // fragment, which then overwrites the whole column on persist (silent
    // data loss, reproduced twice in production) — see
    // cliter/harness-rules/persistence-integrity.md.
    const dataToUpdate = Obj.diffAtomic(payload, study);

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
