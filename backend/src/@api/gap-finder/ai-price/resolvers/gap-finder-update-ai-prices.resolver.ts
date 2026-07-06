/**
 * @aurora-catalyst-generated
 * @source cliter/gap-finder/ai-price.aurora.yaml
 */
import { GapFinderAiPrice, GapFinderUpdateAiPricesInput } from '@api/graphql';
import { GapFinderUpdateAiPricesHandler } from '@app/gap-finder/ai-price';
import { Auth } from '@aurora/decorators';
import { Auditing, AuditingMeta, QueryStatement, Timezone } from '@aurorajs.dev/core-back';
import { Args, Mutation, Resolver } from '@nestjs/graphql';

@Resolver()
@Auth('gapFinder.aiPrice.update')
export class GapFinderUpdateAiPricesResolver {
  constructor(private readonly handler: GapFinderUpdateAiPricesHandler) {}

  @Mutation('gapFinderUpdateAiPrices')
  async main(
    @Args('payload') payload: GapFinderUpdateAiPricesInput,
    @Args('query') queryStatement?: QueryStatement,
    @Args('constraint') constraint?: QueryStatement,
    @Timezone() timezone?: string,
    @Auditing() auditing?: AuditingMeta,
  ): Promise<GapFinderAiPrice[]> {
    return await this.handler.main(payload, queryStatement, constraint, {
      timezone,
      repositoryOptions: { auditing },
    });
  }
}
