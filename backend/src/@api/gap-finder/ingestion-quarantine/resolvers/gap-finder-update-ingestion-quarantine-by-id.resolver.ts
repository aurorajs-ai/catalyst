/**
 * @aurora-catalyst-generated
 * @source cliter/gap-finder/ingestion-quarantine.aurora.yaml
 */
import {
  GapFinderIngestionQuarantine,
  GapFinderUpdateIngestionQuarantineByIdInput,
} from '@api/graphql';
import { GapFinderUpdateIngestionQuarantineByIdHandler } from '@app/gap-finder/ingestion-quarantine';
import { Auth } from '@aurora/decorators';
import { Auditing, AuditingMeta, QueryStatement, Timezone } from '@aurorajs.dev/core-back';
import { Args, Mutation, Resolver } from '@nestjs/graphql';

@Resolver()
@Auth('gapFinder.ingestionQuarantine.update')
export class GapFinderUpdateIngestionQuarantineByIdResolver {
  constructor(private readonly handler: GapFinderUpdateIngestionQuarantineByIdHandler) {}

  @Mutation('gapFinderUpdateIngestionQuarantineById')
  async main(
    @Args('payload') payload: GapFinderUpdateIngestionQuarantineByIdInput,
    @Args('constraint') constraint?: QueryStatement,
    @Timezone() timezone?: string,
    @Auditing() auditing?: AuditingMeta,
  ): Promise<GapFinderIngestionQuarantine> {
    return await this.handler.main(payload, constraint, {
      timezone,
      repositoryOptions: { auditing },
    });
  }
}
