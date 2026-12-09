/**
 * @aurora-catalyst-generated
 * @source blueprint/fiscal/tax.module.yaml
 */
import { FiscalTaxDto } from '@api/fiscal/tax/index.js';
import { FiscalDeleteTaxesHandler } from '@app/fiscal/tax/index.js';
import { Auth } from '@aurora/decorators/index.js';
import { Auditing, AuditingMeta, QueryStatement, Timezone } from '@aurorajs.dev/core-back';
import { Body, Controller, Delete } from '@nestjs/common';
import { ApiBody, ApiOkResponse, ApiOperation, ApiQuery, ApiTags } from '@nestjs/swagger';

@ApiTags('[fiscal] tax')
@Controller('fiscal/taxes/delete')
@Auth('fiscal.tax.delete')
export class FiscalDeleteTaxesController {
  constructor(private readonly handler: FiscalDeleteTaxesHandler) {}

  @Delete()
  @ApiOperation({ summary: 'Delete taxes in batch according to query' })
  @ApiOkResponse({
    description: 'The records has been deleted successfully.',
    type: [FiscalTaxDto],
  })
  @ApiBody({ type: Object })
  @ApiQuery({ name: 'query', type: Object })
  async main(
    @Body('query') queryStatement?: QueryStatement,
    @Body('constraint') constraint?: QueryStatement,
    @Timezone() timezone?: string,
    @Auditing() auditing?: AuditingMeta,
  ) {
    return await this.handler.main(queryStatement, constraint, {
      timezone,
      repositoryOptions: { auditing },
    });
  }
}
