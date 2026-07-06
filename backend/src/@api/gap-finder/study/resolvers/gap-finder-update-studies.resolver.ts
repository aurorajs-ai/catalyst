/**
 * @aurora-catalyst-generated
 * @source cliter/gap-finder/study.aurora.yaml
 */
import { GapFinderStudy, GapFinderUpdateStudiesInput } from '@api/graphql';
import { GapFinderUpdateStudiesHandler } from '@app/gap-finder/study';
import { Auth } from '@aurora/decorators';
import { Auditing, AuditingMeta, QueryStatement, Timezone } from '@aurorajs.dev/core-back';
import { Args, Mutation, Resolver } from '@nestjs/graphql';

@Resolver()
@Auth('gapFinder.study.update')
export class GapFinderUpdateStudiesResolver {
  constructor(private readonly handler: GapFinderUpdateStudiesHandler) {}

  @Mutation('gapFinderUpdateStudies')
  async main(
    @Args('payload') payload: GapFinderUpdateStudiesInput,
    @Args('query') queryStatement?: QueryStatement,
    @Args('constraint') constraint?: QueryStatement,
    @Timezone() timezone?: string,
    @Auditing() auditing?: AuditingMeta,
  ): Promise<GapFinderStudy[]> {
    return await this.handler.main(payload, queryStatement, constraint, {
      timezone,
      repositoryOptions: { auditing },
    });
  }
}
