/**
 * @aurora-catalyst-generated
 * @source cliter/gap-finder/ai-usage.aurora.yaml
 */
import { GapFinderAiUsage } from '@api/graphql';
import { GapFinderGetAiUsagesService } from '@app/gap-finder/ai-usage';
import { GapFinderAiUsageFieldSchema } from '@app/gap-finder/ai-usage/domain';
import { Format, HandlerMeta, QueryStatement } from '@aurorajs.dev/core-back';
import { Injectable } from '@nestjs/common';

@Injectable()
export class GapFinderGetAiUsagesHandler {
  constructor(private readonly getService: GapFinderGetAiUsagesService) {}

  @Format(GapFinderAiUsageFieldSchema)
  async main(
    queryStatement?: QueryStatement,
    constraint?: QueryStatement,
    handlerMeta?: HandlerMeta,
  ): Promise<GapFinderAiUsage[]> {
    return await this.getService.main(queryStatement, constraint, handlerMeta);
  }
}
