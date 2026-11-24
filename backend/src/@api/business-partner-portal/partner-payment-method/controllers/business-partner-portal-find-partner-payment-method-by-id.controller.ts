/**
 * @aurora-catalyst-generated
 * @source blueprint/business-partner-portal/partner-payment-method.module.yaml
 */
import { BusinessPartnerPortalPartnerPaymentMethodDto } from '@api/business-partner-portal/partner-payment-method/index.js';
import { BusinessPartnerPortalFindPartnerPaymentMethodByIdHandler } from '@app/business-partner-portal/partner-payment-method/index.js';
import { Auth } from '@aurora/decorators/index.js';
import { QueryStatement, Timezone } from '@aurorajs.dev/core-back';
import { Body, Controller, HttpCode, Param, Post } from '@nestjs/common';
import { ApiOkResponse, ApiOperation, ApiTags } from '@nestjs/swagger';

@ApiTags('[business-partner-portal] partner-payment-method')
@Controller('business-partner-portal/partner-payment-method/find')
@Auth('businessPartnerPortal.partnerPaymentMethod.get')
export class BusinessPartnerPortalFindPartnerPaymentMethodByIdController {
  constructor(private readonly handler: BusinessPartnerPortalFindPartnerPaymentMethodByIdHandler) {}

  @Post(':id')
  @HttpCode(200)
  @ApiOperation({ summary: 'Find partner-payment-method by id' })
  @ApiOkResponse({
    description: 'The record has been successfully requested.',
    type: BusinessPartnerPortalPartnerPaymentMethodDto,
  })
  async main(
    @Param('id') id: string,
    @Body('constraint') constraint?: QueryStatement,
    @Timezone() timezone?: string,
  ) {
    return await this.handler.main(id, constraint, {
      timezone,
    });
  }
}
