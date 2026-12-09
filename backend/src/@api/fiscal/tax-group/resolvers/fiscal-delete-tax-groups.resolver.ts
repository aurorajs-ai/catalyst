/**
 * @aurora-catalyst-generated
 * @source blueprint/fiscal/tax-group.module.yaml
 */
import { FiscalTaxGroup } from '@api/graphql.js';
import { FiscalDeleteTaxGroupsHandler } from '@app/fiscal/tax-group/index.js';
import { Auth } from '@aurora/decorators/index.js';
import { Auditing, AuditingMeta, QueryStatement, Timezone } from '@aurorajs.dev/core-back';
import { Args, Mutation, Resolver } from '@nestjs/graphql';

@Resolver()
@Auth('fiscal.taxGroup.delete')
export class FiscalDeleteTaxGroupsResolver {
  constructor(private readonly handler: FiscalDeleteTaxGroupsHandler) {}

  @Mutation('fiscalDeleteTaxGroups')
  async main(
    @Args('query') queryStatement?: QueryStatement,
    @Args('constraint') constraint?: QueryStatement,
    @Timezone() timezone?: string,
    @Auditing() auditing?: AuditingMeta,
  ): Promise<FiscalTaxGroup[]> {
    return await this.handler.main(queryStatement, constraint, {
      timezone,
      repositoryOptions: { auditing },
    });
  }
}
