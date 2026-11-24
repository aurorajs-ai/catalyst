/**
 * @aurora-catalyst-generated
 * @source blueprint/fiscal/tax-position.module.yaml
 */
import { FiscalTaxPosition, FiscalUpdateTaxPositionByIdInput } from '@api/graphql.js';
import { FiscalUpdateTaxPositionByIdHandler } from '@app/fiscal/tax-position/index.js';
import { Auth } from '@aurora/decorators/index.js';
import { Auditing, AuditingMeta, QueryStatement, Timezone } from '@aurorajs.dev/core-back';
import { Args, Mutation, Resolver } from '@nestjs/graphql';

@Resolver()
@Auth('fiscal.taxPosition.update')
export class FiscalUpdateTaxPositionByIdResolver {
  constructor(private readonly handler: FiscalUpdateTaxPositionByIdHandler) {}

  @Mutation('fiscalUpdateTaxPositionById')
  async main(
    @Args('payload') payload: FiscalUpdateTaxPositionByIdInput,
    @Args('constraint') constraint?: QueryStatement,
    @Timezone() timezone?: string,
    @Auditing() auditing?: AuditingMeta,
  ): Promise<FiscalTaxPosition> {
    return await this.handler.main(payload, constraint, {
      timezone,
      repositoryOptions: { auditing },
    });
  }
}
