/**
 * @aurora-catalyst-generated
 * @source cliter/gap-finder/source-registry.aurora.yaml
 */
import { Pagination } from '@api/graphql';
import { GapFinderPaginateSourceRegistriesHandler } from '@app/gap-finder/source-registry';
import { Auth } from '@aurora/decorators';
import { QueryStatement, Timezone } from '@aurorajs.dev/core-back';
import { Args, Query, Resolver } from '@nestjs/graphql';

@Resolver()
@Auth('gapFinder.sourceRegistry.get')
export class GapFinderPaginateSourceRegistriesResolver {
  constructor(private readonly handler: GapFinderPaginateSourceRegistriesHandler) {}

  @Query('gapFinderPaginateSourceRegistries')
  async main(
    @Args('query') queryStatement?: QueryStatement,
    @Args('constraint') constraint?: QueryStatement,
    @Timezone() timezone?: string,
  ): Promise<Pagination> {
    return await this.handler.main(queryStatement, constraint, {
      timezone,
    });
  }
}
