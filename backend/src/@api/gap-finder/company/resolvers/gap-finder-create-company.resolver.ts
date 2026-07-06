/**
 * @aurora-catalyst-generated
 * @source cliter/gap-finder/company.aurora.yaml
 */
import { GapFinderCompany, GapFinderCreateCompanyInput } from '@api/graphql';
import { GapFinderCreateCompanyHandler } from '@app/gap-finder/company';
import { Auth } from '@aurora/decorators';
import { Auditing, AuditingMeta, Timezone } from '@aurorajs.dev/core-back';
import { Args, Mutation, Resolver } from '@nestjs/graphql';

@Resolver()
@Auth('gapFinder.company.create')
export class GapFinderCreateCompanyResolver {
  constructor(private readonly handler: GapFinderCreateCompanyHandler) {}

  @Mutation('gapFinderCreateCompany')
  async main(
    @Args('payload') payload: GapFinderCreateCompanyInput,
    @Timezone() timezone?: string,
    @Auditing() auditing?: AuditingMeta,
  ): Promise<GapFinderCompany> {
    return await this.handler.main(payload, {
      timezone,
      repositoryOptions: { auditing },
    });
  }
}
