/**
 * @aurora-catalyst-generated
 * @source cliter/gap-finder/source-registry.aurora.yaml
 */
import { GapFinderCreateSourceRegistryInput, GapFinderSourceRegistry } from '@api/graphql';
import { GapFinderCreateSourceRegistryHandler } from '@app/gap-finder/source-registry';
import { Auth } from '@aurora/decorators';
import { Auditing, AuditingMeta, Timezone } from '@aurorajs.dev/core-back';
import { Args, Mutation, Resolver } from '@nestjs/graphql';

@Resolver()
@Auth('gapFinder.sourceRegistry.create')
export class GapFinderCreateSourceRegistryResolver {
  constructor(private readonly handler: GapFinderCreateSourceRegistryHandler) {}

  @Mutation('gapFinderCreateSourceRegistry')
  async main(
    @Args('payload') payload: GapFinderCreateSourceRegistryInput,
    @Timezone() timezone?: string,
    @Auditing() auditing?: AuditingMeta,
  ): Promise<GapFinderSourceRegistry> {
    return await this.handler.main(payload, {
      timezone,
      repositoryOptions: { auditing },
    });
  }
}
