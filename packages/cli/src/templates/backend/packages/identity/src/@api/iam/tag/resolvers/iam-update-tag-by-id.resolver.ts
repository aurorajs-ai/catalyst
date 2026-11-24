/**
 * @aurora-catalyst-generated
 * @source blueprint/iam/tag.module.yaml
 */
import { IamTag, IamUpdateTagByIdInput } from '@api/graphql.js';
import { IamUpdateTagByIdHandler } from '@app/iam/tag/index.js';
import { Auth } from '@aurora/decorators/index.js';
import { Auditing, AuditingMeta, QueryStatement, Timezone } from '@aurorajs.dev/core-back';
import { Args, Mutation, Resolver } from '@nestjs/graphql';

@Resolver()
@Auth('iam.tag.update')
export class IamUpdateTagByIdResolver {
  constructor(private readonly handler: IamUpdateTagByIdHandler) {}

  @Mutation('iamUpdateTagById')
  async main(
    @Args('payload') payload: IamUpdateTagByIdInput,
    @Args('constraint') constraint?: QueryStatement,
    @Timezone() timezone?: string,
    @Auditing() auditing?: AuditingMeta,
  ): Promise<IamTag> {
    return await this.handler.main(payload, constraint, {
      timezone,
      repositoryOptions: { auditing },
    });
  }
}
