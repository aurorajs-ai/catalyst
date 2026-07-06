/**
 * @aurora-catalyst-generated
 * @source cliter/gap-finder/ai-price.aurora.yaml
 */
import { GapFinderAiPrice } from '@api/graphql';
import { GapFinderDeleteAiPriceByIdHandler } from '@app/gap-finder/ai-price';
import { Auth } from '@aurora/decorators';
import { Auditing, AuditingMeta, QueryStatement, Timezone } from '@aurorajs.dev/core-back';
import { Args, Mutation, Resolver } from '@nestjs/graphql';

@Resolver()
@Auth('gapFinder.aiPrice.delete')
export class GapFinderDeleteAiPriceByIdResolver {
  constructor(private readonly handler: GapFinderDeleteAiPriceByIdHandler) {}

  @Mutation('gapFinderDeleteAiPriceById')
  async main(
    @Args('id') id: string,
    @Args('constraint') constraint?: QueryStatement,
    @Timezone() timezone?: string,
    @Auditing() auditing?: AuditingMeta,
  ): Promise<GapFinderAiPrice> {
    return await this.handler.main(id, constraint, {
      timezone,
      repositoryOptions: { auditing },
    });
  }
}
