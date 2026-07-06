/**
 * @aurora-catalyst-generated
 * @source cliter/gap-finder/source-registry.aurora.yaml
 */
import { GapFinderCreateSourceRegistryInput } from '@api/graphql';
import { GapFinderCreateSourceRegistriesHandler } from '@app/gap-finder/source-registry';
import { Auth } from '@aurora/decorators';
import { Auditing, AuditingMeta, Timezone } from '@aurorajs.dev/core-back';
import { Args, Mutation, Resolver } from '@nestjs/graphql';

@Resolver()
@Auth('gapFinder.sourceRegistry.create')
export class GapFinderCreateSourceRegistriesResolver {
  constructor(private readonly handler: GapFinderCreateSourceRegistriesHandler) {}

  @Mutation('gapFinderCreateSourceRegistries')
  async main(
    @Args('payload') payload: GapFinderCreateSourceRegistryInput[],
    @Timezone() timezone?: string,
    @Auditing() auditing?: AuditingMeta,
  ): Promise<boolean> {
    return await this.handler.main(payload, {
      timezone,
      repositoryOptions: { auditing },
    });
  }
}
