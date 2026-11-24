/**
 * @aurora-catalyst-generated
 * @source blueprint/fiscal/tax.module.yaml
 */
import { FiscalCreateTaxInput, FiscalTax } from '@api/graphql.js';
import { FiscalCreateTaxHandler } from '@app/fiscal/tax/index.js';
import { Auth } from '@aurora/decorators/index.js';
import { Auditing, AuditingMeta, Timezone } from '@aurorajs.dev/core-back';
import { Args, Mutation, Resolver } from '@nestjs/graphql';

@Resolver()
@Auth('fiscal.tax.create')
export class FiscalCreateTaxResolver {
  constructor(private readonly handler: FiscalCreateTaxHandler) {}

  @Mutation('fiscalCreateTax')
  async main(
    @Args('payload') payload: FiscalCreateTaxInput,
    @Timezone() timezone?: string,
    @Auditing() auditing?: AuditingMeta,
  ): Promise<FiscalTax> {
    return await this.handler.main(payload, {
      timezone,
      repositoryOptions: { auditing },
    });
  }
}
