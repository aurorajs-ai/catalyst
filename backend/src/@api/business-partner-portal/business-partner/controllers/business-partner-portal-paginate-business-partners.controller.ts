/**
 * @aurora-catalyst-generated
 * @source blueprint/business-partner-portal/business-partner.module.yaml
 */
import { BusinessPartnerPortalPaginateBusinessPartnersHandler } from '@app/business-partner-portal/business-partner/index.js';
import { Auth } from '@aurora/decorators/index.js';
import { Pagination, QueryStatement, Timezone } from '@aurorajs.dev/core-back';
import { Body, Controller, HttpCode, Post } from '@nestjs/common';
import { ApiOkResponse, ApiOperation, ApiQuery, ApiTags } from '@nestjs/swagger';

@ApiTags('[business-partner-portal] business-partner')
@Controller('business-partner-portal/business-partners/paginate')
@Auth('businessPartnerPortal.businessPartner.get')
export class BusinessPartnerPortalPaginateBusinessPartnersController {
  constructor(private readonly handler: BusinessPartnerPortalPaginateBusinessPartnersHandler) {}

  @Post()
  @HttpCode(200)
  @ApiOperation({ summary: 'Paginate business-partners' })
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
