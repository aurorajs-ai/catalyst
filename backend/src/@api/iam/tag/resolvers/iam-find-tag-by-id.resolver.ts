/**
 * @aurora-catalyst-generated
 * @source blueprint/iam/tag.module.yaml
 */
import { IamTag } from '@api/graphql.js';
import { IamFindTagByIdHandler } from '@app/iam/tag/index.js';
import { Auth } from '@aurora/decorators/index.js';
import { QueryStatement, Timezone } from '@aurorajs.dev/core-back';
import { Args, Query, Resolver } from '@nestjs/graphql';

@Resolver()
@Auth('iam.tag.get')
export class IamFindTagByIdResolver {
  constructor(private readonly handler: IamFindTagByIdHandler) {}

  @Query('iamFindTagById')
  async main(
    @Args('id') id: string,
    @Args('constraint') constraint?: QueryStatement,
    @Timezone() timezone?: string,
  ): Promise<IamTag> {
    return await this.handler.main(id, constraint, {
      timezone,
    });
  }
}
