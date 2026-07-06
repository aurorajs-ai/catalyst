/**
 * @aurora-catalyst-generated
 * @source cliter/gap-finder/ai-usage.aurora.yaml
 */
import { GapFinderAiUsage } from '@api/graphql';
import {
  GapFinderDeleteAiUsageByIdService,
  GapFinderFindAiUsageByIdService,
} from '@app/gap-finder/ai-usage';
import { GapFinderAiUsageFieldSchema } from '@app/gap-finder/ai-usage/domain';
import { EmitEvent, Format, HandlerMeta, QueryStatement } from '@aurorajs.dev/core-back';
import { Injectable, NotFoundException } from '@nestjs/common';
import { EventEmitter2 } from '@nestjs/event-emitter';

@Injectable()
export class GapFinderDeleteAiUsageByIdHandler {
  constructor(
    private readonly eventEmitter: EventEmitter2,
    private readonly deleteByIdService: GapFinderDeleteAiUsageByIdService,
    private readonly findByIdService: GapFinderFindAiUsageByIdService,
  ) {}

  @EmitEvent('gapFinder.aiUsage.deleted')
  @Format(GapFinderAiUsageFieldSchema)
  async main(
    id: string,
    constraint?: QueryStatement,
    handlerMeta?: HandlerMeta,
  ): Promise<GapFinderAiUsage> {
    const aiUsage = await this.findByIdService.main(id, constraint, handlerMeta);

    if (!aiUsage) {
      throw new NotFoundException(`GapFinderAiUsage with id: ${id}, not found`);
    }

    await this.deleteByIdService.main(id, constraint, handlerMeta);

    return aiUsage;
  }
}
