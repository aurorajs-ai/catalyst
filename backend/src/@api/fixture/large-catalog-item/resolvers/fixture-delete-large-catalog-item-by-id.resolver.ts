/**
 * @aurora-catalyst-generated
 * @source blueprint/fixture/large-catalog-item.module.yaml
 */
import { FixtureLargeCatalogItem } from '@api/graphql.js';
import { FixtureDeleteLargeCatalogItemByIdHandler } from '@app/fixture/large-catalog-item/index.js';
import { Auth } from '@aurora/decorators/index.js';
import { Auditing, AuditingMeta, QueryStatement, Timezone } from '@aurorajs.dev/core-back';
import { Args, Mutation, Resolver } from '@nestjs/graphql';

@Resolver()
@Auth('fixture.largeCatalogItem.delete')
export class FixtureDeleteLargeCatalogItemByIdResolver {
  constructor(private readonly handler: FixtureDeleteLargeCatalogItemByIdHandler) {}

  @Mutation('fixtureDeleteLargeCatalogItemById')
  async main(
    @Args('id') id: string,
    @Args('constraint') constraint?: QueryStatement,
    @Timezone() timezone?: string,
    @Auditing() auditing?: AuditingMeta,
  ): Promise<FixtureLargeCatalogItem> {
    return await this.handler.main(id, constraint, {
      timezone,
      repositoryOptions: { auditing },
    });
  }
}
