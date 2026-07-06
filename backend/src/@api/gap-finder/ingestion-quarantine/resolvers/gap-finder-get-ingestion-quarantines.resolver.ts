/**
 * @aurora-catalyst-generated
 * @source cliter/gap-finder/ingestion-quarantine.aurora.yaml
 */
import { GapFinderIngestionQuarantine } from '@api/graphql';
import { GapFinderGetIngestionQuarantinesHandler } from '@app/gap-finder/ingestion-quarantine';
import { Auth } from '@aurora/decorators';
import { QueryStatement, Timezone } from '@aurorajs.dev/core-back';
import { Args, Query, Resolver } from '@nestjs/graphql';

@Resolver()
@Auth('gapFinder.ingestionQuarantine.get')
export class GapFinderGetIngestionQuarantinesResolver {
  constructor(private readonly handler: GapFinderGetIngestionQuarantinesHandler) {}

  @Query('gapFinderGetIngestionQuarantines')
  async main(
    @Args('query') queryStatement?: QueryStatement,
    @Args('constraint') constraint?: QueryStatement,
    @Timezone() timezone?: string,
  ): Promise<GapFinderIngestionQuarantine[]> {
    return await this.handler.main(queryStatement, constraint, {
      timezone,
    });
  }
}
