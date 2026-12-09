/**
 * @aurora-catalyst-generated
 * @source blueprint/fixture/custom-field-parent.module.yaml
 */
import { FixtureCustomFieldParent } from '@api/graphql.js';
import { FixtureDeleteCustomFieldParentByIdHandler } from '@app/fixture/custom-field-parent/index.js';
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
@Auth('fixture.customFieldParent.delete')
export class FixtureDeleteCustomFieldParentByIdResolver {
  constructor(private readonly handler: FixtureDeleteCustomFieldParentByIdHandler) {}

  @Mutation('fixtureDeleteCustomFieldParentById')
  async main(
    @Args('id') id: string,
    @Args('constraint') constraint?: QueryStatement,
    @Timezone() timezone?: string,
    @ContentLanguage() contentLanguage?: string,
    @Auditing() auditing?: AuditingMeta,
  ): Promise<FixtureCustomFieldParent> {
    return await this.handler.main(id, constraint, {
      timezone,
      meta: { contentLanguage },
      repositoryOptions: { auditing },
    });
  }
}
