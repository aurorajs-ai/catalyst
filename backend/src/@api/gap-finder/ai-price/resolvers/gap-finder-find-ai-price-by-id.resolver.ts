/**
 * @aurora-catalyst-generated
 * @source cliter/gap-finder/ai-price.aurora.yaml
 */
import { GapFinderAiPrice } from '@api/graphql';
import { GapFinderFindAiPriceByIdHandler } from '@app/gap-finder/ai-price';
import { Auth } from '@aurora/decorators';
import { QueryStatement, Timezone } from '@aurorajs.dev/core-back';
import { Args, Query, Resolver } from '@nestjs/graphql';

@Resolver()
@Auth('gapFinder.aiPrice.get')
export class GapFinderFindAiPriceByIdResolver {
  constructor(private readonly handler: GapFinderFindAiPriceByIdHandler) {}

  @Query('gapFinderFindAiPriceById')
  async main(
    @Args('id') id: string,
    @Args('constraint') constraint?: QueryStatement,
    @Timezone() timezone?: string,
  ): Promise<GapFinderAiPrice> {
    return await this.handler.main(id, constraint, {
      timezone,
    });
  }
}
