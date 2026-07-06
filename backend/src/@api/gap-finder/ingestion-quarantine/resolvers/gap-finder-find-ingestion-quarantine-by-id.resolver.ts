/**
 * @aurora-catalyst-generated
 * @source cliter/gap-finder/ingestion-quarantine.aurora.yaml
 */
import { GapFinderIngestionQuarantine } from '@api/graphql';
import { GapFinderFindIngestionQuarantineByIdHandler } from '@app/gap-finder/ingestion-quarantine';
import { Auth } from '@aurora/decorators';
import { QueryStatement, Timezone } from '@aurorajs.dev/core-back';
import { Args, Query, Resolver } from '@nestjs/graphql';

@Resolver()
@Auth('gapFinder.ingestionQuarantine.get')
export class GapFinderFindIngestionQuarantineByIdResolver {
  constructor(private readonly handler: GapFinderFindIngestionQuarantineByIdHandler) {}

  @Query('gapFinderFindIngestionQuarantineById')
  async main(
    @Args('id') id: string,
    @Args('constraint') constraint?: QueryStatement,
    @Timezone() timezone?: string,
  ): Promise<GapFinderIngestionQuarantine> {
    return await this.handler.main(id, constraint, {
      timezone,
    });
  }
}
