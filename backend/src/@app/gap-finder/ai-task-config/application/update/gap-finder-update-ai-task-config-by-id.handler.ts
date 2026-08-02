/**
 * @aurora-catalyst-generated
 * @source cliter/gap-finder/ai-task-config.aurora.yaml
 */
import { GapFinderAiTaskConfig, GapFinderUpdateAiTaskConfigByIdInput } from '@api/graphql';
import {
  GapFinderFindAiTaskConfigByIdService,
  GapFinderUpdateAiTaskConfigByIdService,
} from '@app/gap-finder/ai-task-config';
import { GapFinderAiTaskConfigFieldSchema } from '@app/gap-finder/ai-task-config/domain';
import { ApplySchema, EmitEvent, HandlerMeta, Obj, QueryStatement } from '@aurorajs.dev/core-back';
import { Injectable, NotFoundException } from '@nestjs/common';
import { EventEmitter2 } from '@nestjs/event-emitter';

@Injectable()
export class GapFinderUpdateAiTaskConfigByIdHandler {
  constructor(
    private readonly eventEmitter: EventEmitter2,
    private readonly updateByIdService: GapFinderUpdateAiTaskConfigByIdService,
    private readonly findByIdService: GapFinderFindAiTaskConfigByIdService,
  ) {}

  @EmitEvent('gapFinder.aiTaskConfig.updated')
  @ApplySchema(GapFinderAiTaskConfigFieldSchema)
  async main(
    payload: GapFinderUpdateAiTaskConfigByIdInput,
    constraint?: QueryStatement,
    handlerMeta?: HandlerMeta,
  ): Promise<GapFinderAiTaskConfig> {
    const aiTaskConfig = await this.findByIdService.main(payload.id, constraint, handlerMeta);

    if (!aiTaskConfig) {
      throw new NotFoundException(`GapFinderAiTaskConfig with id: ${payload.id}, not found`);
    }

    // HR-PERSISTENCE-001: compute this delta with Obj.diffAtomic, never Obj.diff.
    // Obj.diff recurses into arrays/objects and would emit only the changed
    // fragment, which then overwrites the whole column on persist (silent
    // data loss, reproduced twice in production) — see
    // cliter/harness-rules/persistence-integrity.md.
    const dataToUpdate = Obj.diffAtomic(payload, aiTaskConfig);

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
