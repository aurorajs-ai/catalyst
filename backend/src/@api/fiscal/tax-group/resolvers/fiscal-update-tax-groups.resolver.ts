/**
 * @aurora-catalyst-generated
 * @source blueprint/fiscal/tax-group.module.yaml
 */
import { FiscalTaxGroup, FiscalUpdateTaxGroupsInput } from '@api/graphql.js';
import { FiscalUpdateTaxGroupsHandler } from '@app/fiscal/tax-group/index.js';
import { Auth } from '@aurora/decorators/index.js';
import { Auditing, AuditingMeta, QueryStatement, Timezone } from '@aurorajs.dev/core-back';
import { Args, Mutation, Resolver } from '@nestjs/graphql';

@Resolver()
@Auth('fiscal.taxGroup.update')
export class FiscalUpdateTaxGroupsResolver {
  constructor(private readonly handler: FiscalUpdateTaxGroupsHandler) {}

  @Mutation('fiscalUpdateTaxGroups')
  async main(
    @Args('payload') payload: FiscalUpdateTaxGroupsInput,
    @Args('query') queryStatement?: QueryStatement,
    @Args('constraint') constraint?: QueryStatement,
    @Timezone() timezone?: string,
    @Auditing() auditing?: AuditingMeta,
  ): Promise<FiscalTaxGroup[]> {
    return await this.handler.main(payload, queryStatement, constraint, {
      timezone,
      repositoryOptions: { auditing },
    });
  }
}
