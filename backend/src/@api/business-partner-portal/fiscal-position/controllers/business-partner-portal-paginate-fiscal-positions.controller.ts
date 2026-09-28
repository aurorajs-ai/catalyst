/**
 * @aurora-catalyst-generated
 * @source cliter/business-partner-portal/fiscal-position.aurora.yaml
 */
import { BusinessPartnerPortalPaginateFiscalPositionsHandler } from '@app/business-partner-portal/fiscal-position/index.js';
import { Auth } from '@aurora/decorators/index.js';
import { Pagination, QueryStatement, Timezone } from '@aurorajs.dev/core-back';
import { Body, Controller, HttpCode, Post } from '@nestjs/common';
import { ApiOkResponse, ApiOperation, ApiQuery, ApiTags } from '@nestjs/swagger';

@ApiTags('[business-partner-portal] fiscal-position')
@Controller('business-partner-portal/fiscal-positions/paginate')
@Auth('businessPartnerPortal.fiscalPosition.get')
export class BusinessPartnerPortalPaginateFiscalPositionsController {
  constructor(private readonly handler: BusinessPartnerPortalPaginateFiscalPositionsHandler) {}

  @Post()
  @HttpCode(200)
  @ApiOperation({ summary: 'Paginate fiscal-positions' })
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
