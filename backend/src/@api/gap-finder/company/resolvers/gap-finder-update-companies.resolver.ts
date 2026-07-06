/**
 * @aurora-catalyst-generated
 * @source cliter/gap-finder/company.aurora.yaml
 */
import { GapFinderCompany, GapFinderUpdateCompaniesInput } from '@api/graphql';
import { GapFinderUpdateCompaniesHandler } from '@app/gap-finder/company';
import { Auth } from '@aurora/decorators';
import { Auditing, AuditingMeta, QueryStatement, Timezone } from '@aurorajs.dev/core-back';
import { Args, Mutation, Resolver } from '@nestjs/graphql';

@Resolver()
@Auth('gapFinder.company.update')
export class GapFinderUpdateCompaniesResolver {
  constructor(private readonly handler: GapFinderUpdateCompaniesHandler) {}

  @Mutation('gapFinderUpdateCompanies')
  async main(
    @Args('payload') payload: GapFinderUpdateCompaniesInput,
    @Args('query') queryStatement?: QueryStatement,
    @Args('constraint') constraint?: QueryStatement,
    @Timezone() timezone?: string,
    @Auditing() auditing?: AuditingMeta,
  ): Promise<GapFinderCompany[]> {
    return await this.handler.main(payload, queryStatement, constraint, {
      timezone,
      repositoryOptions: { auditing },
    });
  }
}
