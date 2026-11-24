/**
 * @aurora-catalyst-generated
 * @source blueprint/fiscal/tax-group.module.yaml
 */
import { FiscalTaxGroup } from '@api/graphql.js';
import { FiscalFindTaxGroupByIdHandler } from '@app/fiscal/tax-group/index.js';
import { Auth } from '@aurora/decorators/index.js';
import { QueryStatement, Timezone } from '@aurorajs.dev/core-back';
import { Args, Query, Resolver } from '@nestjs/graphql';

@Resolver()
@Auth('fiscal.taxGroup.get')
export class FiscalFindTaxGroupByIdResolver {
  constructor(private readonly handler: FiscalFindTaxGroupByIdHandler) {}

  @Query('fiscalFindTaxGroupById')
  async main(
    @Args('id') id: string,
    @Args('constraint') constraint?: QueryStatement,
    @Timezone() timezone?: string,
  ): Promise<FiscalTaxGroup> {
    return await this.handler.main(id, constraint, {
      timezone,
    });
  }
}
