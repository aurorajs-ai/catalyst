/**
 * @aurora-catalyst-generated
 * @source blueprint/iam/tag.module.yaml
 */
import { IamCreateTagInput, IamTag } from '@api/graphql.js';
import { IamCreateTagHandler } from '@app/iam/tag/index.js';
import { Auth } from '@aurora/decorators/index.js';
import { Auditing, AuditingMeta, Timezone } from '@aurorajs.dev/core-back';
import { Args, Mutation, Resolver } from '@nestjs/graphql';

@Resolver()
@Auth('iam.tag.create')
export class IamCreateTagResolver {
  constructor(private readonly handler: IamCreateTagHandler) {}

  @Mutation('iamCreateTag')
  async main(
    @Args('payload') payload: IamCreateTagInput,
    @Timezone() timezone?: string,
    @Auditing() auditing?: AuditingMeta,
  ): Promise<IamTag> {
    return await this.handler.main(payload, {
      timezone,
      repositoryOptions: { auditing },
    });
  }
}
