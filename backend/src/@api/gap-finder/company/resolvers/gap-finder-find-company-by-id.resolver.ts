/**
 * @aurora-catalyst-generated
 * @source cliter/gap-finder/company.aurora.yaml
 */
import { GapFinderCompany } from '@api/graphql';
import { GapFinderFindCompanyByIdHandler } from '@app/gap-finder/company';
import { Auth } from '@aurora/decorators';
import { QueryStatement, Timezone } from '@aurorajs.dev/core-back';
import { Args, Query, Resolver } from '@nestjs/graphql';

@Resolver()
@Auth('gapFinder.company.get')
export class GapFinderFindCompanyByIdResolver {
  constructor(private readonly handler: GapFinderFindCompanyByIdHandler) {}

  @Query('gapFinderFindCompanyById')
  async main(
    @Args('id') id: string,
    @Args('constraint') constraint?: QueryStatement,
    @Timezone() timezone?: string,
  ): Promise<GapFinderCompany> {
    return await this.handler.main(id, constraint, {
      timezone,
    });
  }
}
