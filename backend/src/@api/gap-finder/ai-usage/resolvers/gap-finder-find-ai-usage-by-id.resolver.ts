/**
 * @aurora-catalyst-generated
 * @source cliter/gap-finder/ai-usage.aurora.yaml
 */
import { GapFinderAiUsage } from '@api/graphql';
import { GapFinderFindAiUsageByIdHandler } from '@app/gap-finder/ai-usage';
import { Auth } from '@aurora/decorators';
import { QueryStatement, Timezone } from '@aurorajs.dev/core-back';
import { Args, Query, Resolver } from '@nestjs/graphql';

@Resolver()
@Auth('gapFinder.aiUsage.get')
export class GapFinderFindAiUsageByIdResolver {
  constructor(private readonly handler: GapFinderFindAiUsageByIdHandler) {}

  @Query('gapFinderFindAiUsageById')
  async main(
    @Args('id') id: string,
    @Args('constraint') constraint?: QueryStatement,
    @Timezone() timezone?: string,
  ): Promise<GapFinderAiUsage> {
    return await this.handler.main(id, constraint, {
      timezone,
    });
  }
}
