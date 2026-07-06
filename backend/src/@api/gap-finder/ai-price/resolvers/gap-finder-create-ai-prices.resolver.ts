/**
 * @aurora-catalyst-generated
 * @source cliter/gap-finder/ai-price.aurora.yaml
 */
import { GapFinderCreateAiPriceInput } from '@api/graphql';
import { GapFinderCreateAiPricesHandler } from '@app/gap-finder/ai-price';
import { Auth } from '@aurora/decorators';
import { Auditing, AuditingMeta, Timezone } from '@aurorajs.dev/core-back';
import { Args, Mutation, Resolver } from '@nestjs/graphql';

@Resolver()
@Auth('gapFinder.aiPrice.create')
export class GapFinderCreateAiPricesResolver {
  constructor(private readonly handler: GapFinderCreateAiPricesHandler) {}

  @Mutation('gapFinderCreateAiPrices')
  async main(
    @Args('payload') payload: GapFinderCreateAiPriceInput[],
    @Timezone() timezone?: string,
    @Auditing() auditing?: AuditingMeta,
  ): Promise<boolean> {
    return await this.handler.main(payload, {
      timezone,
      repositoryOptions: { auditing },
    });
  }
}
