/**
 * @aurora-catalyst-generated
 * @source cliter/gap-finder/investment-idea.aurora.yaml
 */
import { GapFinderInvestmentIdea } from '@api/graphql';
import { GapFinderDeleteInvestmentIdeaByIdHandler } from '@app/gap-finder/investment-idea';
import { Auth } from '@aurora/decorators';
import { Auditing, AuditingMeta, QueryStatement, Timezone } from '@aurorajs.dev/core-back';
import { Args, Mutation, Resolver } from '@nestjs/graphql';

@Resolver()
@Auth('gapFinder.investmentIdea.delete')
export class GapFinderDeleteInvestmentIdeaByIdResolver {
  constructor(private readonly handler: GapFinderDeleteInvestmentIdeaByIdHandler) {}

  @Mutation('gapFinderDeleteInvestmentIdeaById')
  async main(
    @Args('id') id: string,
    @Args('constraint') constraint?: QueryStatement,
    @Timezone() timezone?: string,
    @Auditing() auditing?: AuditingMeta,
  ): Promise<GapFinderInvestmentIdea> {
    return await this.handler.main(id, constraint, {
      timezone,
      repositoryOptions: { auditing },
    });
  }
}
