/**
 * @aurora-catalyst-generated
 * @source cliter/gap-finder/company.aurora.yaml
 */
import { GapFinderCompany, GapFinderUpdateCompanyByIdInput } from '@api/graphql';
import { GapFinderUpdateCompanyByIdHandler } from '@app/gap-finder/company';
import { Auth } from '@aurora/decorators';
import { Auditing, AuditingMeta, QueryStatement, Timezone } from '@aurorajs.dev/core-back';
import { Args, Mutation, Resolver } from '@nestjs/graphql';

@Resolver()
@Auth('gapFinder.company.update')
export class GapFinderUpdateCompanyByIdResolver {
  constructor(private readonly handler: GapFinderUpdateCompanyByIdHandler) {}

  @Mutation('gapFinderUpdateCompanyById')
  async main(
    @Args('payload') payload: GapFinderUpdateCompanyByIdInput,
    @Args('constraint') constraint?: QueryStatement,
    @Timezone() timezone?: string,
    @Auditing() auditing?: AuditingMeta,
  ): Promise<GapFinderCompany> {
    return await this.handler.main(payload, constraint, {
      timezone,
      repositoryOptions: { auditing },
    });
  }
}
