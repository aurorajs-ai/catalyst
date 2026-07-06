/**
 * @aurora-catalyst-generated
 * @source cliter/gap-finder/annual-financial.aurora.yaml
 */
import { GapFinderAnnualFinancial, GapFinderUpdateAnnualFinancialsInput } from '@api/graphql';
import { GapFinderUpdateAnnualFinancialsHandler } from '@app/gap-finder/annual-financial';
import { Auth } from '@aurora/decorators';
import { Auditing, AuditingMeta, QueryStatement, Timezone } from '@aurorajs.dev/core-back';
import { Args, Mutation, Resolver } from '@nestjs/graphql';

@Resolver()
@Auth('gapFinder.annualFinancial.update')
export class GapFinderUpdateAnnualFinancialsResolver {
  constructor(private readonly handler: GapFinderUpdateAnnualFinancialsHandler) {}

  @Mutation('gapFinderUpdateAnnualFinancials')
  async main(
    @Args('payload') payload: GapFinderUpdateAnnualFinancialsInput,
    @Args('query') queryStatement?: QueryStatement,
    @Args('constraint') constraint?: QueryStatement,
    @Timezone() timezone?: string,
    @Auditing() auditing?: AuditingMeta,
  ): Promise<GapFinderAnnualFinancial[]> {
    return await this.handler.main(payload, queryStatement, constraint, {
      timezone,
      repositoryOptions: { auditing },
    });
  }
}
