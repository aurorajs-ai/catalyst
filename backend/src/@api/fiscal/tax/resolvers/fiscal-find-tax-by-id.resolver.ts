/**
 * @aurora-catalyst-generated
 * @source blueprint/fiscal/tax.module.yaml
 */
import { FiscalTax } from '@api/graphql.js';
import { FiscalFindTaxByIdHandler } from '@app/fiscal/tax/index.js';
import { Auth } from '@aurora/decorators/index.js';
import { ContentLanguage, QueryStatement, Timezone } from '@aurorajs.dev/core-back';
import { Args, Query, Resolver } from '@nestjs/graphql';

@Resolver()
@Auth('fiscal.tax.get')
export class FiscalFindTaxByIdResolver {
  constructor(private readonly handler: FiscalFindTaxByIdHandler) {}

  @Query('fiscalFindTaxById')
  async main(
    @Args('id') id: string,
    @Args('constraint') constraint?: QueryStatement,
    @Timezone() timezone?: string,
    @ContentLanguage() contentLanguage?: string,
  ): Promise<FiscalTax> {
    return await this.handler.main(id, constraint, {
      timezone,
      meta: { contentLanguage },
    });
  }
}
