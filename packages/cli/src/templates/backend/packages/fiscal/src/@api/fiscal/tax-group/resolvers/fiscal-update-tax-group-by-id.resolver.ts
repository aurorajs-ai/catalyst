/**
 * @aurora-catalyst-generated
 * @source blueprint/fiscal/tax-group.module.yaml
 */
import { FiscalTaxGroup, FiscalUpdateTaxGroupByIdInput } from '@api/graphql.js';
import { FiscalUpdateTaxGroupByIdHandler } from '@app/fiscal/tax-group/index.js';
import { Auth } from '@aurora/decorators/index.js';
import { Auditing, AuditingMeta, QueryStatement, Timezone } from '@aurorajs.dev/core-back';
import { Args, Mutation, Resolver } from '@nestjs/graphql';

@Resolver()
@Auth('fiscal.taxGroup.update')
export class FiscalUpdateTaxGroupByIdResolver {
  constructor(private readonly handler: FiscalUpdateTaxGroupByIdHandler) {}

  @Mutation('fiscalUpdateTaxGroupById')
  async main(
    @Args('payload') payload: FiscalUpdateTaxGroupByIdInput,
    @Args('constraint') constraint?: QueryStatement,
    @Timezone() timezone?: string,
    @Auditing() auditing?: AuditingMeta,
  ): Promise<FiscalTaxGroup> {
    return await this.handler.main(payload, constraint, {
      timezone,
      repositoryOptions: { auditing },
    });
  }
}
