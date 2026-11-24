/**
 * @aurora-catalyst-generated
 * @source blueprint/fiscal/tax.module.yaml
 */
import { FiscalTax, FiscalUpdateTaxesInput } from '@api/graphql.js';
import { FiscalUpdateTaxesHandler } from '@app/fiscal/tax/index.js';
import { Auth } from '@aurora/decorators/index.js';
import { Auditing, AuditingMeta, QueryStatement, Timezone } from '@aurorajs.dev/core-back';
import { Args, Mutation, Resolver } from '@nestjs/graphql';

@Resolver()
@Auth('fiscal.tax.update')
export class FiscalUpdateTaxesResolver {
  constructor(private readonly handler: FiscalUpdateTaxesHandler) {}

  @Mutation('fiscalUpdateTaxes')
  async main(
    @Args('payload') payload: FiscalUpdateTaxesInput,
    @Args('query') queryStatement?: QueryStatement,
    @Args('constraint') constraint?: QueryStatement,
    @Timezone() timezone?: string,
    @Auditing() auditing?: AuditingMeta,
  ): Promise<FiscalTax[]> {
    return await this.handler.main(payload, queryStatement, constraint, {
      timezone,
      repositoryOptions: { auditing },
    });
  }
}
