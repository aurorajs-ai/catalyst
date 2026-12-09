/**
 * @aurora-catalyst-generated
 * @source blueprint/fiscal/tax-group.module.yaml
 */
import { FiscalCreateTaxGroupInput, FiscalTaxGroup } from '@api/graphql.js';
import { FiscalCreateTaxGroupHandler } from '@app/fiscal/tax-group/index.js';
import { Auth } from '@aurora/decorators/index.js';
import { Auditing, AuditingMeta, Timezone } from '@aurorajs.dev/core-back';
import { Args, Mutation, Resolver } from '@nestjs/graphql';

@Resolver()
@Auth('fiscal.taxGroup.create')
export class FiscalCreateTaxGroupResolver {
  constructor(private readonly handler: FiscalCreateTaxGroupHandler) {}

  @Mutation('fiscalCreateTaxGroup')
  async main(
    @Args('payload') payload: FiscalCreateTaxGroupInput,
    @Timezone() timezone?: string,
    @Auditing() auditing?: AuditingMeta,
  ): Promise<FiscalTaxGroup> {
    return await this.handler.main(payload, {
      timezone,
      repositoryOptions: { auditing },
    });
  }
}
