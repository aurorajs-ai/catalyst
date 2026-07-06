/**
 * @aurora-catalyst-generated
 * @source cliter/gap-finder/ai-usage.aurora.yaml
 */
import { GapFinderAiUsage } from '@api/graphql';
import { GapFinderFindAiUsageService } from '@app/gap-finder/ai-usage';
import { GapFinderAiUsageFieldSchema } from '@app/gap-finder/ai-usage/domain';
import { Format, HandlerMeta, QueryStatement } from '@aurorajs.dev/core-back';
import { Injectable, NotFoundException } from '@nestjs/common';

@Injectable()
export class GapFinderFindAiUsageHandler {
  constructor(private readonly findService: GapFinderFindAiUsageService) {}

  @Format(GapFinderAiUsageFieldSchema)
  async main(
    queryStatement?: QueryStatement,
    constraint?: QueryStatement,
    handlerMeta?: HandlerMeta,
  ): Promise<GapFinderAiUsage> {
    const aiUsage = await this.findService.main(queryStatement, constraint, handlerMeta);

    if (!aiUsage) {
      throw new NotFoundException(`GapFinderAiUsage not found`);
    }

    return aiUsage;
  }
}
