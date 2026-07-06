/**
 * @aurora-catalyst-generated
 * @source cliter/gap-finder/ai-price.aurora.yaml
 */
import { GapFinderAiPrice, GapFinderUpdateAiPriceByIdInput } from '@api/graphql';
import { GapFinderUpdateAiPriceByIdHandler } from '@app/gap-finder/ai-price';
import { Auth } from '@aurora/decorators';
import { Auditing, AuditingMeta, QueryStatement, Timezone } from '@aurorajs.dev/core-back';
import { Args, Mutation, Resolver } from '@nestjs/graphql';

@Resolver()
@Auth('gapFinder.aiPrice.update')
export class GapFinderUpdateAiPriceByIdResolver {
  constructor(private readonly handler: GapFinderUpdateAiPriceByIdHandler) {}

  @Mutation('gapFinderUpdateAiPriceById')
  async main(
    @Args('payload') payload: GapFinderUpdateAiPriceByIdInput,
    @Args('constraint') constraint?: QueryStatement,
    @Timezone() timezone?: string,
    @Auditing() auditing?: AuditingMeta,
  ): Promise<GapFinderAiPrice> {
    return await this.handler.main(payload, constraint, {
      timezone,
      repositoryOptions: { auditing },
    });
  }
}
