/**
 * @aurora-catalyst-generated
 * @source blueprint/business-partner-portal/legal-entity-contact.module.yaml
 */
import { BusinessPartnerPortalLegalEntityContactDto } from '@api/business-partner-portal/legal-entity-contact/index.js';
import { BusinessPartnerPortalGetLegalEntityContactsHandler } from '@app/business-partner-portal/legal-entity-contact/index.js';
import { Auth } from '@aurora/decorators/index.js';
import { QueryStatement, Timezone } from '@aurorajs.dev/core-back';
import { Body, Controller, HttpCode, Post } from '@nestjs/common';
import { ApiBody, ApiOkResponse, ApiOperation, ApiQuery, ApiTags } from '@nestjs/swagger';

@ApiTags('[business-partner-portal] legal-entity-contact')
@Controller('business-partner-portal/legal-entity-contacts/get')
@Auth('businessPartnerPortal.legalEntityContact.get')
export class BusinessPartnerPortalGetLegalEntityContactsController {
  constructor(private readonly handler: BusinessPartnerPortalGetLegalEntityContactsHandler) {}

  @Post()
  @HttpCode(200)
  @ApiOperation({ summary: 'Get legal-entity-contacts according to query' })
  @ApiOkResponse({
    description: 'The records has been found successfully.',
    type: [BusinessPartnerPortalLegalEntityContactDto],
  })
  @ApiBody({ type: Object })
  @ApiQuery({ name: 'query', type: Object })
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
