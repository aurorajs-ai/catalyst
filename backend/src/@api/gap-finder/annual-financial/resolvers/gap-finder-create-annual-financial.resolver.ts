/**
 * @aurora-catalyst-generated
 * @source cliter/gap-finder/annual-financial.aurora.yaml
 */
import { GapFinderAnnualFinancial, GapFinderCreateAnnualFinancialInput } from '@api/graphql';
import { GapFinderCreateAnnualFinancialHandler } from '@app/gap-finder/annual-financial';
import { Auth } from '@aurora/decorators';
import { Auditing, AuditingMeta, Timezone } from '@aurorajs.dev/core-back';
import { Args, Mutation, Resolver } from '@nestjs/graphql';

@Resolver()
@Auth('gapFinder.annualFinancial.create')
export class GapFinderCreateAnnualFinancialResolver {
  constructor(private readonly handler: GapFinderCreateAnnualFinancialHandler) {}

  @Mutation('gapFinderCreateAnnualFinancial')
  async main(
    @Args('payload') payload: GapFinderCreateAnnualFinancialInput,
    @Timezone() timezone?: string,
    @Auditing() auditing?: AuditingMeta,
  ): Promise<GapFinderAnnualFinancial> {
    return await this.handler.main(payload, {
      timezone,
      repositoryOptions: { auditing },
    });
  }
}
