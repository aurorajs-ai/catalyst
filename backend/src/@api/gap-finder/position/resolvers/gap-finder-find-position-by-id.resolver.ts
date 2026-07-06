/**
 * @aurora-catalyst-generated
 * @source cliter/gap-finder/position.aurora.yaml
 */
import { GapFinderPosition } from '@api/graphql';
import { GapFinderFindPositionByIdHandler } from '@app/gap-finder/position';
import { Auth } from '@aurora/decorators';
import { QueryStatement, Timezone } from '@aurorajs.dev/core-back';
import { Args, Query, Resolver } from '@nestjs/graphql';

@Resolver()
@Auth('gapFinder.position.get')
export class GapFinderFindPositionByIdResolver {
  constructor(private readonly handler: GapFinderFindPositionByIdHandler) {}

  @Query('gapFinderFindPositionById')
  async main(
    @Args('id') id: string,
    @Args('constraint') constraint?: QueryStatement,
    @Timezone() timezone?: string,
  ): Promise<GapFinderPosition> {
    return await this.handler.main(id, constraint, {
      timezone,
    });
  }
}
