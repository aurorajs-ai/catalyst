/**
 * @aurora-catalyst-generated
 * @source cliter/gap-finder/investment-idea.aurora.yaml
 */
import { GapFinderInvestmentIdea, GapFinderUpdateInvestmentIdeaByIdInput } from '@api/graphql';
import { GapFinderUpdateInvestmentIdeaByIdHandler } from '@app/gap-finder/investment-idea';
import { Auth } from '@aurora/decorators';
import { Auditing, AuditingMeta, QueryStatement, Timezone } from '@aurorajs.dev/core-back';
import { Args, Mutation, Resolver } from '@nestjs/graphql';

@Resolver()
@Auth('gapFinder.investmentIdea.update')
export class GapFinderUpdateInvestmentIdeaByIdResolver {
  constructor(private readonly handler: GapFinderUpdateInvestmentIdeaByIdHandler) {}

  @Mutation('gapFinderUpdateInvestmentIdeaById')
  async main(
    @Args('payload') payload: GapFinderUpdateInvestmentIdeaByIdInput,
    @Args('constraint') constraint?: QueryStatement,
    @Timezone() timezone?: string,
    @Auditing() auditing?: AuditingMeta,
  ): Promise<GapFinderInvestmentIdea> {
    return await this.handler.main(payload, constraint, {
      timezone,
      repositoryOptions: { auditing },
    });
  }
}
