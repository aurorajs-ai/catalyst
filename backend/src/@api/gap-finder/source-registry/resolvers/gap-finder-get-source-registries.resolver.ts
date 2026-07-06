/**
 * @aurora-catalyst-generated
 * @source cliter/gap-finder/source-registry.aurora.yaml
 */
import { GapFinderSourceRegistry } from '@api/graphql';
import { GapFinderGetSourceRegistriesHandler } from '@app/gap-finder/source-registry';
import { Auth } from '@aurora/decorators';
import { QueryStatement, Timezone } from '@aurorajs.dev/core-back';
import { Args, Query, Resolver } from '@nestjs/graphql';

@Resolver()
@Auth('gapFinder.sourceRegistry.get')
export class GapFinderGetSourceRegistriesResolver {
  constructor(private readonly handler: GapFinderGetSourceRegistriesHandler) {}

  @Query('gapFinderGetSourceRegistries')
  async main(
    @Args('query') queryStatement?: QueryStatement,
    @Args('constraint') constraint?: QueryStatement,
    @Timezone() timezone?: string,
  ): Promise<GapFinderSourceRegistry[]> {
    return await this.handler.main(queryStatement, constraint, {
      timezone,
    });
  }
}
