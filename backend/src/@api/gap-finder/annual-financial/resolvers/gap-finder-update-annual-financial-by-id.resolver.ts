/**
 * @aurora-catalyst-generated
 * @source cliter/gap-finder/annual-financial.aurora.yaml
 */
import { GapFinderAnnualFinancial, GapFinderUpdateAnnualFinancialByIdInput } from '@api/graphql';
import { GapFinderUpdateAnnualFinancialByIdHandler } from '@app/gap-finder/annual-financial';
import { Auth } from '@aurora/decorators';
import { Auditing, AuditingMeta, QueryStatement, Timezone } from '@aurorajs.dev/core-back';
import { Args, Mutation, Resolver } from '@nestjs/graphql';

@Resolver()
@Auth('gapFinder.annualFinancial.update')
export class GapFinderUpdateAnnualFinancialByIdResolver {
  constructor(private readonly handler: GapFinderUpdateAnnualFinancialByIdHandler) {}

  @Mutation('gapFinderUpdateAnnualFinancialById')
  async main(
    @Args('payload') payload: GapFinderUpdateAnnualFinancialByIdInput,
    @Args('constraint') constraint?: QueryStatement,
    @Timezone() timezone?: string,
    @Auditing() auditing?: AuditingMeta,
  ): Promise<GapFinderAnnualFinancial> {
    return await this.handler.main(payload, constraint, {
      timezone,
      repositoryOptions: { auditing },
    });
  }
}
