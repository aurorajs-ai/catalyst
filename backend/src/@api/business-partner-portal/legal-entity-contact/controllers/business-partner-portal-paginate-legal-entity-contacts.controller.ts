/**
 * @aurora-catalyst-generated
 * @source blueprint/business-partner-portal/legal-entity-contact.module.yaml
 */
import { BusinessPartnerPortalPaginateLegalEntityContactsHandler } from '@app/business-partner-portal/legal-entity-contact/index.js';
import { Auth } from '@aurora/decorators/index.js';
import { Pagination, QueryStatement, Timezone } from '@aurorajs.dev/core-back';
import { Body, Controller, HttpCode, Post } from '@nestjs/common';
import { ApiOkResponse, ApiOperation, ApiQuery, ApiTags } from '@nestjs/swagger';

@ApiTags('[business-partner-portal] legal-entity-contact')
@Controller('business-partner-portal/legal-entity-contacts/paginate')
@Auth('businessPartnerPortal.legalEntityContact.get')
export class BusinessPartnerPortalPaginateLegalEntityContactsController {
  constructor(private readonly handler: BusinessPartnerPortalPaginateLegalEntityContactsHandler) {}

  @Post()
  @HttpCode(200)
  @ApiOperation({ summary: 'Paginate legal-entity-contacts' })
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
