/**
 * @aurora-catalyst-generated
 * @source cliter/gap-finder/source-registry.aurora.yaml
 */
import { GapFinderSourceRegistry, GapFinderUpdateSourceRegistriesInput } from '@api/graphql';
import { GapFinderUpdateSourceRegistriesHandler } from '@app/gap-finder/source-registry';
import { Auth } from '@aurora/decorators';
import { Auditing, AuditingMeta, QueryStatement, Timezone } from '@aurorajs.dev/core-back';
import { Args, Mutation, Resolver } from '@nestjs/graphql';

@Resolver()
@Auth('gapFinder.sourceRegistry.update')
export class GapFinderUpdateSourceRegistriesResolver {
  constructor(private readonly handler: GapFinderUpdateSourceRegistriesHandler) {}

  @Mutation('gapFinderUpdateSourceRegistries')
  async main(
    @Args('payload') payload: GapFinderUpdateSourceRegistriesInput,
    @Args('query') queryStatement?: QueryStatement,
    @Args('constraint') constraint?: QueryStatement,
    @Timezone() timezone?: string,
    @Auditing() auditing?: AuditingMeta,
  ): Promise<GapFinderSourceRegistry[]> {
    return await this.handler.main(payload, queryStatement, constraint, {
      timezone,
      repositoryOptions: { auditing },
    });
  }
}
