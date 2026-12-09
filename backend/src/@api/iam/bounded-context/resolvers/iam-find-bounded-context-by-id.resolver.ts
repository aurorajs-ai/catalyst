/**
 * @aurora-catalyst-generated
 * @source blueprint/iam/bounded-context.module.yaml
 */
import { IamBoundedContext } from '@api/graphql.js';
import { IamFindBoundedContextByIdHandler } from '@app/iam/bounded-context/index.js';
import { Auth } from '@aurora/decorators/index.js';
import { QueryStatement, Timezone } from '@aurorajs.dev/core-back';
import { Args, Query, Resolver } from '@nestjs/graphql';

@Resolver()
@Auth('iam.boundedContext.get')
export class IamFindBoundedContextByIdResolver {
  constructor(private readonly handler: IamFindBoundedContextByIdHandler) {}

  @Query('iamFindBoundedContextById')
  async main(
    @Args('id') id: string,
    @Args('constraint') constraint?: QueryStatement,
    @Timezone() timezone?: string,
  ): Promise<IamBoundedContext> {
    return await this.handler.main(id, constraint, {
      timezone,
    });
  }
}
