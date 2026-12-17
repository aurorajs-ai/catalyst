/**
 * @aurora-catalyst-generated
 * @source blueprint/iam/tag.module.yaml
 */
import { IamTag } from '@api/graphql.js';
import { IamDeleteTagByIdHandler } from '@app/iam/tag/index.js';
import { Auth } from '@aurora/decorators/index.js';
import { QueryStatement, Timezone } from '@aurorajs.dev/core-back';
import { Args, Mutation, Resolver } from '@nestjs/graphql';

@Resolver()
@Auth('iam.tag.delete')
export class IamDeleteTagByIdResolver {
  constructor(private readonly handler: IamDeleteTagByIdHandler) {}

  @Mutation('iamDeleteTagById')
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
