/**
 * @aurora-catalyst-generated
 * @source blueprint/fixture/custom-field-parent.module.yaml
 */
import { FixtureCustomFieldParent, FixtureUpdateCustomFieldParentByIdInput } from '@api/graphql.js';
import { FixtureUpdateCustomFieldParentByIdHandler } from '@app/fixture/custom-field-parent/index.js';
import { Auth } from '@aurora/decorators/index.js';
import {
  Auditing,
  AuditingMeta,
  ContentLanguage,
  QueryStatement,
  Timezone,
} from '@aurorajs.dev/core-back';
import { Args, Mutation, Resolver } from '@nestjs/graphql';

@Resolver()
@Auth('fixture.customFieldParent.update')
export class FixtureUpdateCustomFieldParentByIdResolver {
  constructor(private readonly handler: FixtureUpdateCustomFieldParentByIdHandler) {}

  @Mutation('fixtureUpdateCustomFieldParentById')
  async main(
    @Args('payload') payload: FixtureUpdateCustomFieldParentByIdInput,
    @Args('constraint') constraint?: QueryStatement,
    @Timezone() timezone?: string,
    @ContentLanguage() contentLanguage?: string,
    @Auditing() auditing?: AuditingMeta,
  ): Promise<FixtureCustomFieldParent> {
    return await this.handler.main(payload, constraint, {
      timezone,
      meta: { contentLanguage },
      repositoryOptions: { auditing },
    });
  }
}
