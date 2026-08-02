/**
 * @aurora-catalyst-generated
 * @source cliter/gap-finder/ai-usage.aurora.yaml
 */
import { GapFinderAiUsage, GapFinderUpdateAiUsageByIdInput } from '@api/graphql';
import {
  GapFinderFindAiUsageByIdService,
  GapFinderUpdateAiUsageByIdService,
} from '@app/gap-finder/ai-usage';
import { GapFinderAiUsageFieldSchema } from '@app/gap-finder/ai-usage/domain';
import { ApplySchema, EmitEvent, HandlerMeta, Obj, QueryStatement } from '@aurorajs.dev/core-back';
import { Injectable, NotFoundException } from '@nestjs/common';
import { EventEmitter2 } from '@nestjs/event-emitter';

@Injectable()
export class GapFinderUpdateAiUsageByIdHandler {
  constructor(
    private readonly eventEmitter: EventEmitter2,
    private readonly updateByIdService: GapFinderUpdateAiUsageByIdService,
    private readonly findByIdService: GapFinderFindAiUsageByIdService,
  ) {}

  @EmitEvent('gapFinder.aiUsage.updated')
  @ApplySchema(GapFinderAiUsageFieldSchema)
  async main(
    payload: GapFinderUpdateAiUsageByIdInput,
    constraint?: QueryStatement,
    handlerMeta?: HandlerMeta,
  ): Promise<GapFinderAiUsage> {
    const aiUsage = await this.findByIdService.main(payload.id, constraint, handlerMeta);

    if (!aiUsage) {
      throw new NotFoundException(`GapFinderAiUsage with id: ${payload.id}, not found`);
    }

    const dataToUpdate = Obj.diffAtomic(payload, aiUsage);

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
