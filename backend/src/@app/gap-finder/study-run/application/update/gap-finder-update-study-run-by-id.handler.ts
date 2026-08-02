/**
 * @aurora-catalyst-generated
 * @source cliter/gap-finder/study-run.aurora.yaml
 */
import { GapFinderStudyRun, GapFinderUpdateStudyRunByIdInput } from '@api/graphql';
import {
  GapFinderFindStudyRunByIdService,
  GapFinderUpdateStudyRunByIdService,
} from '@app/gap-finder/study-run';
import { GapFinderStudyRunFieldSchema } from '@app/gap-finder/study-run/domain';
import { ApplySchema, EmitEvent, HandlerMeta, Obj, QueryStatement } from '@aurorajs.dev/core-back';
import { Injectable, NotFoundException } from '@nestjs/common';
import { EventEmitter2 } from '@nestjs/event-emitter';

@Injectable()
export class GapFinderUpdateStudyRunByIdHandler {
  constructor(
    private readonly eventEmitter: EventEmitter2,
    private readonly updateByIdService: GapFinderUpdateStudyRunByIdService,
    private readonly findByIdService: GapFinderFindStudyRunByIdService,
  ) {}

  @EmitEvent('gapFinder.studyRun.updated')
  @ApplySchema(GapFinderStudyRunFieldSchema)
  async main(
    payload: GapFinderUpdateStudyRunByIdInput,
    constraint?: QueryStatement,
    handlerMeta?: HandlerMeta,
  ): Promise<GapFinderStudyRun> {
    const studyRun = await this.findByIdService.main(payload.id, constraint, handlerMeta);

    if (!studyRun) {
      throw new NotFoundException(`GapFinderStudyRun with id: ${payload.id}, not found`);
    }

    // HR-PERSISTENCE-001: compute this delta with Obj.diffAtomic, never Obj.diff.
    // Obj.diff recurses into arrays/objects and would emit only the changed
    // fragment, which then overwrites the whole column on persist (silent
    // data loss, reproduced twice in production) — see
    // cliter/harness-rules/persistence-integrity.md.
    const dataToUpdate = Obj.diffAtomic(payload, studyRun);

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
