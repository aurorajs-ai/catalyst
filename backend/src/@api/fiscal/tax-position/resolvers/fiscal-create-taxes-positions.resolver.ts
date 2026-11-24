/**
 * @aurora-catalyst-generated
 * @source blueprint/fiscal/tax-position.module.yaml
 */
import { FiscalCreateTaxPositionInput } from '@api/graphql.js';
import { FiscalCreateTaxesPositionsHandler } from '@app/fiscal/tax-position/index.js';
import { Auth } from '@aurora/decorators/index.js';
import { Auditing, AuditingMeta, Timezone } from '@aurorajs.dev/core-back';
import { Args, Mutation, Resolver } from '@nestjs/graphql';

@Resolver()
@Auth('fiscal.taxPosition.create')
export class FiscalCreateTaxesPositionsResolver {
  constructor(private readonly handler: FiscalCreateTaxesPositionsHandler) {}

  @Mutation('fiscalCreateTaxesPositions')
  async main(
    @Args('payload') payload: FiscalCreateTaxPositionInput[],
    @Timezone() timezone?: string,
    @Auditing() auditing?: AuditingMeta,
  ): Promise<boolean> {
    return await this.handler.main(payload, {
      timezone,
      repositoryOptions: { auditing },
    });
  }
}
