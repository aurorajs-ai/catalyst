/**
 * @aurora-catalyst-generated
 * @source cliter/gap-finder/annual-financial.aurora.yaml
 */
import { GapFinderCreateAnnualFinancialInput } from '@api/graphql';
import { GapFinderCreateAnnualFinancialsHandler } from '@app/gap-finder/annual-financial';
import { Auth } from '@aurora/decorators';
import { Auditing, AuditingMeta, Timezone } from '@aurorajs.dev/core-back';
import { Args, Mutation, Resolver } from '@nestjs/graphql';

@Resolver()
@Auth('gapFinder.annualFinancial.create')
export class GapFinderCreateAnnualFinancialsResolver {
  constructor(private readonly handler: GapFinderCreateAnnualFinancialsHandler) {}

  @Mutation('gapFinderCreateAnnualFinancials')
  async main(
    @Args('payload') payload: GapFinderCreateAnnualFinancialInput[],
    @Timezone() timezone?: string,
    @Auditing() auditing?: AuditingMeta,
  ): Promise<boolean> {
    return await this.handler.main(payload, {
      timezone,
      repositoryOptions: { auditing },
    });
  }
}
