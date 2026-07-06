/**
 * @aurora-catalyst-generated
 * @source cliter/gap-finder/ingestion-quarantine.aurora.yaml
 */
import {
  GapFinderCreateIngestionQuarantineInput,
  GapFinderIngestionQuarantine,
} from '@api/graphql';
import { GapFinderCreateIngestionQuarantineHandler } from '@app/gap-finder/ingestion-quarantine';
import { Auth } from '@aurora/decorators';
import { Auditing, AuditingMeta, Timezone } from '@aurorajs.dev/core-back';
import { Args, Mutation, Resolver } from '@nestjs/graphql';

@Resolver()
@Auth('gapFinder.ingestionQuarantine.create')
export class GapFinderCreateIngestionQuarantineResolver {
  constructor(private readonly handler: GapFinderCreateIngestionQuarantineHandler) {}

  @Mutation('gapFinderCreateIngestionQuarantine')
  async main(
    @Args('payload') payload: GapFinderCreateIngestionQuarantineInput,
    @Timezone() timezone?: string,
    @Auditing() auditing?: AuditingMeta,
  ): Promise<GapFinderIngestionQuarantine> {
    return await this.handler.main(payload, {
      timezone,
      repositoryOptions: { auditing },
    });
  }
}
