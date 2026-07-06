/**
 * @aurora-catalyst-generated
 * @source cliter/gap-finder/source-registry.aurora.yaml
 */
import { GapFinderSourceRegistry } from '@api/graphql';
import { GapFinderFindSourceRegistryByIdHandler } from '@app/gap-finder/source-registry';
import { Auth } from '@aurora/decorators';
import { QueryStatement, Timezone } from '@aurorajs.dev/core-back';
import { Args, Query, Resolver } from '@nestjs/graphql';

@Resolver()
@Auth('gapFinder.sourceRegistry.get')
export class GapFinderFindSourceRegistryByIdResolver {
  constructor(private readonly handler: GapFinderFindSourceRegistryByIdHandler) {}

  @Query('gapFinderFindSourceRegistryById')
  async main(
    @Args('id') id: string,
    @Args('constraint') constraint?: QueryStatement,
    @Timezone() timezone?: string,
  ): Promise<GapFinderSourceRegistry> {
    return await this.handler.main(id, constraint, {
      timezone,
    });
  }
}
