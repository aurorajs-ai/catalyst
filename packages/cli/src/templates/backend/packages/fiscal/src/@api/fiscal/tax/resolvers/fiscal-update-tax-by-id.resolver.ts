/**
 * @aurora-catalyst-generated
 * @source blueprint/fiscal/tax.module.yaml
 */
import { FiscalTax, FiscalUpdateTaxByIdInput } from '@api/graphql.js';
import { FiscalUpdateTaxByIdHandler } from '@app/fiscal/tax/index.js';
import { Auth } from '@aurora/decorators/index.js';
import { Auditing, AuditingMeta, QueryStatement, Timezone } from '@aurorajs.dev/core-back';
import { Args, Mutation, Resolver } from '@nestjs/graphql';

@Resolver()
@Auth('fiscal.tax.update')
export class FiscalUpdateTaxByIdResolver {
  constructor(private readonly handler: FiscalUpdateTaxByIdHandler) {}

  @Mutation('fiscalUpdateTaxById')
  async main(
    @Args('payload') payload: FiscalUpdateTaxByIdInput,
    @Args('constraint') constraint?: QueryStatement,
    @Timezone() timezone?: string,
    @Auditing() auditing?: AuditingMeta,
  ): Promise<FiscalTax> {
    return await this.handler.main(payload, constraint, {
      timezone,
      repositoryOptions: { auditing },
    });
  }
}
