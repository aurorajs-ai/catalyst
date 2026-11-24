/**
 * @aurora-catalyst-generated
 * @source blueprint/business-partner-portal/payment-method.module.yaml
 */
import { BusinessPartnerPortalPaymentMethodDto } from '@api/business-partner-portal/payment-method/index.js';
import { BusinessPartnerPortalGetPaymentMethodsHandler } from '@app/business-partner-portal/payment-method/index.js';
import { Auth } from '@aurora/decorators/index.js';
import { QueryStatement, Timezone } from '@aurorajs.dev/core-back';
import { Body, Controller, HttpCode, Post } from '@nestjs/common';
import { ApiBody, ApiOkResponse, ApiOperation, ApiQuery, ApiTags } from '@nestjs/swagger';

@ApiTags('[business-partner-portal] payment-method')
@Controller('business-partner-portal/payment-methods/get')
@Auth('businessPartnerPortal.paymentMethod.get')
export class BusinessPartnerPortalGetPaymentMethodsController {
  constructor(private readonly handler: BusinessPartnerPortalGetPaymentMethodsHandler) {}

  @Post()
  @HttpCode(200)
  @ApiOperation({ summary: 'Get payment-methods according to query' })
  @ApiOkResponse({
    description: 'The records has been found successfully.',
    type: [BusinessPartnerPortalPaymentMethodDto],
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
