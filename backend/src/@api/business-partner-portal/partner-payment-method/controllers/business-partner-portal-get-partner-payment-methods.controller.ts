/**
 * @aurora-catalyst-generated
 * @source blueprint/business-partner-portal/partner-payment-method.module.yaml
 */
import { BusinessPartnerPortalPartnerPaymentMethodDto } from '@api/business-partner-portal/partner-payment-method/index.js';
import { BusinessPartnerPortalGetPartnerPaymentMethodsHandler } from '@app/business-partner-portal/partner-payment-method/index.js';
import { Auth } from '@aurora/decorators/index.js';
import { QueryStatement, Timezone } from '@aurorajs.dev/core-back';
import { Body, Controller, HttpCode, Post } from '@nestjs/common';
import { ApiBody, ApiOkResponse, ApiOperation, ApiQuery, ApiTags } from '@nestjs/swagger';

@ApiTags('[business-partner-portal] partner-payment-method')
@Controller('business-partner-portal/partner-payment-methods/get')
@Auth('businessPartnerPortal.partnerPaymentMethod.get')
export class BusinessPartnerPortalGetPartnerPaymentMethodsController {
  constructor(private readonly handler: BusinessPartnerPortalGetPartnerPaymentMethodsHandler) {}

  @Post()
  @HttpCode(200)
  @ApiOperation({ summary: 'Get partner-payment-methods according to query' })
  @ApiOkResponse({
    description: 'The records has been found successfully.',
    type: [BusinessPartnerPortalPartnerPaymentMethodDto],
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
