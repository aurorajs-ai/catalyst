/**
 * @aurora-catalyst-generated
 * @source cliter/gap-finder/ai-usage.aurora.yaml
 */
import { GapFinderAiUsage } from '@api/graphql';
import { GapFinderFindAiUsageByIdService } from '@app/gap-finder/ai-usage';
import { GapFinderAiUsageFieldSchema } from '@app/gap-finder/ai-usage/domain';
import { Format, HandlerMeta, QueryStatement } from '@aurorajs.dev/core-back';
import { Injectable, NotFoundException } from '@nestjs/common';

@Injectable()
export class GapFinderFindAiUsageByIdHandler {
  constructor(private readonly findByIdService: GapFinderFindAiUsageByIdService) {}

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

    return aiUsage;
  }
}
