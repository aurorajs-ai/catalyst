/**
 * @aurora-catalyst-generated
 * @source blueprint/fiscal/tax-position.module.yaml
 */
import { FiscalTaxPosition } from '@api/graphql.js';
import { FiscalDeleteTaxPositionByIdHandler } from '@app/fiscal/tax-position/index.js';
import { Auth } from '@aurora/decorators/index.js';
import { Auditing, AuditingMeta, QueryStatement, Timezone } from '@aurorajs.dev/core-back';
import { Args, Mutation, Resolver } from '@nestjs/graphql';

@Resolver()
@Auth('fiscal.taxPosition.delete')
export class FiscalDeleteTaxPositionByIdResolver {
  constructor(private readonly handler: FiscalDeleteTaxPositionByIdHandler) {}

  @Mutation('fiscalDeleteTaxPositionById')
  async main(
    @Args('taxId') taxId: string,
    @Args('positionId') positionId: string,
    @Args('constraint') constraint?: QueryStatement,
    @Timezone() timezone?: string,
    @Auditing() auditing?: AuditingMeta,
  ): Promise<FiscalTaxPosition> {
    return await this.handler.main(taxId, positionId, constraint, {
      timezone,
      repositoryOptions: { auditing },
    });
  }
}
