/**
 * @aurora-catalyst-generated
 * @source blueprint/business-partner-portal/partner-payment-method.module.yaml
 */
import { BusinessPartnerPortalPartnerPaymentMethodDto } from '@api/business-partner-portal/partner-payment-method/index.js';
import { BusinessPartnerPortalFindPartnerPaymentMethodHandler } from '@app/business-partner-portal/partner-payment-method/index.js';
import { Auth } from '@aurora/decorators/index.js';
import { QueryStatement, Timezone } from '@aurorajs.dev/core-back';
import { Body, Controller, HttpCode, Post } from '@nestjs/common';
import { ApiBody, ApiOkResponse, ApiOperation, ApiQuery, ApiTags } from '@nestjs/swagger';

@ApiTags('[business-partner-portal] partner-payment-method')
@Controller('business-partner-portal/partner-payment-method/find')
@Auth('businessPartnerPortal.partnerPaymentMethod.get')
export class BusinessPartnerPortalFindPartnerPaymentMethodController {
  constructor(private readonly handler: BusinessPartnerPortalFindPartnerPaymentMethodHandler) {}

  @Post()
  @HttpCode(200)
  @ApiOperation({ summary: 'Find partner-payment-method according to query' })
  @ApiOkResponse({
    description: 'The record has been successfully created.',
    type: BusinessPartnerPortalPartnerPaymentMethodDto,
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
