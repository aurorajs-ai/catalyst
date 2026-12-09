/**
 * @aurora-catalyst-generated
 * @source blueprint/fiscal/tax-position.module.yaml
 */
import { FiscalTaxPosition, FiscalUpdateTaxesPositionsInput } from '@api/graphql.js';
import { FiscalUpdateTaxesPositionsHandler } from '@app/fiscal/tax-position/index.js';
import { Auth } from '@aurora/decorators/index.js';
import { Auditing, AuditingMeta, QueryStatement, Timezone } from '@aurorajs.dev/core-back';
import { Args, Mutation, Resolver } from '@nestjs/graphql';

@Resolver()
@Auth('fiscal.taxPosition.update')
export class FiscalUpdateTaxesPositionsResolver {
  constructor(private readonly handler: FiscalUpdateTaxesPositionsHandler) {}

  @Mutation('fiscalUpdateTaxesPositions')
  async main(
    @Args('payload') payload: FiscalUpdateTaxesPositionsInput,
    @Args('query') queryStatement?: QueryStatement,
    @Args('constraint') constraint?: QueryStatement,
    @Timezone() timezone?: string,
    @Auditing() auditing?: AuditingMeta,
  ): Promise<FiscalTaxPosition[]> {
    return await this.handler.main(payload, queryStatement, constraint, {
      timezone,
      repositoryOptions: { auditing },
    });
  }
}
