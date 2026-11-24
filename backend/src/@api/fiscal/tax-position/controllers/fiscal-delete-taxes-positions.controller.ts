/**
 * @aurora-catalyst-generated
 * @source blueprint/fiscal/tax-position.module.yaml
 */
import { FiscalTaxPositionDto } from '@api/fiscal/tax-position/index.js';
import { FiscalDeleteTaxesPositionsHandler } from '@app/fiscal/tax-position/index.js';
import { Auth } from '@aurora/decorators/index.js';
import { Auditing, AuditingMeta, QueryStatement, Timezone } from '@aurorajs.dev/core-back';
import { Body, Controller, Delete } from '@nestjs/common';
import { ApiBody, ApiOkResponse, ApiOperation, ApiQuery, ApiTags } from '@nestjs/swagger';

@ApiTags('[fiscal] tax-position')
@Controller('fiscal/taxes-positions/delete')
@Auth('fiscal.taxPosition.delete')
export class FiscalDeleteTaxesPositionsController {
  constructor(private readonly handler: FiscalDeleteTaxesPositionsHandler) {}

  @Delete()
  @ApiOperation({ summary: 'Delete taxes-positions in batch according to query' })
  @ApiOkResponse({
    description: 'The records has been deleted successfully.',
    type: [FiscalTaxPositionDto],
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
