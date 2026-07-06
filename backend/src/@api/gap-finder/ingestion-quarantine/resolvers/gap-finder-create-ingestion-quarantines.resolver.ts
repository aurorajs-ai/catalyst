/**
 * @aurora-catalyst-generated
 * @source cliter/gap-finder/ingestion-quarantine.aurora.yaml
 */
import { GapFinderCreateIngestionQuarantineInput } from '@api/graphql';
import { GapFinderCreateIngestionQuarantinesHandler } from '@app/gap-finder/ingestion-quarantine';
import { Auth } from '@aurora/decorators';
import { Auditing, AuditingMeta, Timezone } from '@aurorajs.dev/core-back';
import { Args, Mutation, Resolver } from '@nestjs/graphql';

@Resolver()
@Auth('gapFinder.ingestionQuarantine.create')
export class GapFinderCreateIngestionQuarantinesResolver {
  constructor(private readonly handler: GapFinderCreateIngestionQuarantinesHandler) {}

  @Mutation('gapFinderCreateIngestionQuarantines')
  async main(
    @Args('payload') payload: GapFinderCreateIngestionQuarantineInput[],
    @Timezone() timezone?: string,
    @Auditing() auditing?: AuditingMeta,
  ): Promise<boolean> {
    return await this.handler.main(payload, {
      timezone,
      repositoryOptions: { auditing },
    });
  }
}
