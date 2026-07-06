/**
 * @aurora-catalyst-generated
 * @source cliter/gap-finder/source-registry.aurora.yaml
 */
import { GapFinderSourceRegistry, GapFinderUpdateSourceRegistryByIdInput } from '@api/graphql';
import { GapFinderUpdateSourceRegistryByIdHandler } from '@app/gap-finder/source-registry';
import { Auth } from '@aurora/decorators';
import { Auditing, AuditingMeta, QueryStatement, Timezone } from '@aurorajs.dev/core-back';
import { Args, Mutation, Resolver } from '@nestjs/graphql';

@Resolver()
@Auth('gapFinder.sourceRegistry.update')
export class GapFinderUpdateSourceRegistryByIdResolver {
  constructor(private readonly handler: GapFinderUpdateSourceRegistryByIdHandler) {}

  @Mutation('gapFinderUpdateSourceRegistryById')
  async main(
    @Args('payload') payload: GapFinderUpdateSourceRegistryByIdInput,
    @Args('constraint') constraint?: QueryStatement,
    @Timezone() timezone?: string,
    @Auditing() auditing?: AuditingMeta,
  ): Promise<GapFinderSourceRegistry> {
    return await this.handler.main(payload, constraint, {
      timezone,
      repositoryOptions: { auditing },
    });
  }
}
