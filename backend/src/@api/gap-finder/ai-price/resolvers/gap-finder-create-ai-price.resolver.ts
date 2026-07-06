/**
 * @aurora-catalyst-generated
 * @source cliter/gap-finder/ai-price.aurora.yaml
 */
import { GapFinderAiPrice, GapFinderCreateAiPriceInput } from '@api/graphql';
import { GapFinderCreateAiPriceHandler } from '@app/gap-finder/ai-price';
import { Auth } from '@aurora/decorators';
import { Auditing, AuditingMeta, Timezone } from '@aurorajs.dev/core-back';
import { Args, Mutation, Resolver } from '@nestjs/graphql';

@Resolver()
@Auth('gapFinder.aiPrice.create')
export class GapFinderCreateAiPriceResolver {
  constructor(private readonly handler: GapFinderCreateAiPriceHandler) {}

  @Mutation('gapFinderCreateAiPrice')
  async main(
    @Args('payload') payload: GapFinderCreateAiPriceInput,
    @Timezone() timezone?: string,
    @Auditing() auditing?: AuditingMeta,
  ): Promise<GapFinderAiPrice> {
    return await this.handler.main(payload, {
      timezone,
      repositoryOptions: { auditing },
    });
  }
}
