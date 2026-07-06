/**
 * @aurora-catalyst-generated
 * @source cliter/gap-finder/position.aurora.yaml
 */
import { GapFinderPosition, GapFinderUpdatePositionByIdInput } from '@api/graphql';
import { GapFinderUpdatePositionByIdHandler } from '@app/gap-finder/position';
import { Auth } from '@aurora/decorators';
import { Auditing, AuditingMeta, QueryStatement, Timezone } from '@aurorajs.dev/core-back';
import { Args, Mutation, Resolver } from '@nestjs/graphql';

@Resolver()
@Auth('gapFinder.position.update')
export class GapFinderUpdatePositionByIdResolver {
  constructor(private readonly handler: GapFinderUpdatePositionByIdHandler) {}

  @Mutation('gapFinderUpdatePositionById')
  async main(
    @Args('payload') payload: GapFinderUpdatePositionByIdInput,
    @Args('constraint') constraint?: QueryStatement,
    @Timezone() timezone?: string,
    @Auditing() auditing?: AuditingMeta,
  ): Promise<GapFinderPosition> {
    return await this.handler.main(payload, constraint, {
      timezone,
      repositoryOptions: { auditing },
    });
  }
}
