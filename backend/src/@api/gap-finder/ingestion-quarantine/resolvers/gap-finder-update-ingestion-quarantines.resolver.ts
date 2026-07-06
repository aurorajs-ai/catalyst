/**
 * @aurora-catalyst-generated
 * @source cliter/gap-finder/ingestion-quarantine.aurora.yaml
 */
import {
  GapFinderIngestionQuarantine,
  GapFinderUpdateIngestionQuarantinesInput,
} from '@api/graphql';
import { GapFinderUpdateIngestionQuarantinesHandler } from '@app/gap-finder/ingestion-quarantine';
import { Auth } from '@aurora/decorators';
import { Auditing, AuditingMeta, QueryStatement, Timezone } from '@aurorajs.dev/core-back';
import { Args, Mutation, Resolver } from '@nestjs/graphql';

@Resolver()
@Auth('gapFinder.ingestionQuarantine.update')
export class GapFinderUpdateIngestionQuarantinesResolver {
  constructor(private readonly handler: GapFinderUpdateIngestionQuarantinesHandler) {}

  @Mutation('gapFinderUpdateIngestionQuarantines')
  async main(
    @Args('payload') payload: GapFinderUpdateIngestionQuarantinesInput,
    @Args('query') queryStatement?: QueryStatement,
    @Args('constraint') constraint?: QueryStatement,
    @Timezone() timezone?: string,
    @Auditing() auditing?: AuditingMeta,
  ): Promise<GapFinderIngestionQuarantine[]> {
    return await this.handler.main(payload, queryStatement, constraint, {
      timezone,
      repositoryOptions: { auditing },
    });
  }
}
