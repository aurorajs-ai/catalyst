/**
 * @aurora-catalyst-generated
 * @source blueprint/fiscal/tax-position.module.yaml
 */
import { FiscalPaginateTaxesPositionsHandler } from '@app/fiscal/tax-position/index.js';
import { Auth } from '@aurora/decorators/index.js';
import { Pagination, QueryStatement, Timezone } from '@aurorajs.dev/core-back';
import { Body, Controller, HttpCode, Post } from '@nestjs/common';
import { ApiOkResponse, ApiOperation, ApiQuery, ApiTags } from '@nestjs/swagger';

@ApiTags('[fiscal] tax-position')
@Controller('fiscal/taxes-positions/paginate')
@Auth('fiscal.taxPosition.get')
export class FiscalPaginateTaxesPositionsController {
  constructor(private readonly handler: FiscalPaginateTaxesPositionsHandler) {}

  @Post()
  @HttpCode(200)
  @ApiOperation({ summary: 'Paginate taxes-positions' })
  @ApiOkResponse({ description: 'The records has been paginated successfully.', type: Pagination })
  @ApiQuery({ name: 'queryStatement', type: Object })
  @ApiQuery({ name: 'constraint', type: Object })
  async main(
    @Body('query') queryStatement?: QueryStatement,
    @Body('constraint') constraint?: QueryStatement,
    @Timezone() timezone?: string,
  ) {
    return await this.handler.main(queryStatement, constraint, {
      timezone,
    });
  }
}
