/**
 * @aurora-catalyst-generated
 * @source cliter/gap-finder/ai-usage.aurora.yaml
 */
import { GapFinderAiUsage } from '@api/graphql';
import {
  GapFinderDeleteAiUsagesService,
  GapFinderGetAiUsagesService,
} from '@app/gap-finder/ai-usage';
import { GapFinderAiUsageFieldSchema } from '@app/gap-finder/ai-usage/domain';
import { EmitEvent, Format, HandlerMeta, QueryStatement } from '@aurorajs.dev/core-back';
import { Injectable } from '@nestjs/common';
import { EventEmitter2 } from '@nestjs/event-emitter';

@Injectable()
export class GapFinderDeleteAiUsagesHandler {
  constructor(
    private readonly eventEmitter: EventEmitter2,
    private readonly deleteService: GapFinderDeleteAiUsagesService,
    private readonly getService: GapFinderGetAiUsagesService,
  ) {}

  @EmitEvent('gapFinder.aiUsage.deleted')
  @Format(GapFinderAiUsageFieldSchema)
  async main(
    queryStatement?: QueryStatement,
    constraint?: QueryStatement,
    handlerMeta?: HandlerMeta,
  ): Promise<GapFinderAiUsage[]> {
    const aiUsages = await this.getService.main(queryStatement, constraint, handlerMeta);

    await this.deleteService.main(queryStatement, constraint, handlerMeta);

    return aiUsages;
  }
}
