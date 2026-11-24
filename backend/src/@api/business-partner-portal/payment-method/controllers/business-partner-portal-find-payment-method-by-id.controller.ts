/**
 * @aurora-catalyst-generated
 * @source blueprint/business-partner-portal/payment-method.module.yaml
 */
import { BusinessPartnerPortalPaymentMethodDto } from '@api/business-partner-portal/payment-method/index.js';
import { BusinessPartnerPortalFindPaymentMethodByIdHandler } from '@app/business-partner-portal/payment-method/index.js';
import { Auth } from '@aurora/decorators/index.js';
import { QueryStatement, Timezone } from '@aurorajs.dev/core-back';
import { Body, Controller, HttpCode, Param, Post } from '@nestjs/common';
import { ApiOkResponse, ApiOperation, ApiTags } from '@nestjs/swagger';

@ApiTags('[business-partner-portal] payment-method')
@Controller('business-partner-portal/payment-method/find')
@Auth('businessPartnerPortal.paymentMethod.get')
export class BusinessPartnerPortalFindPaymentMethodByIdController {
  constructor(private readonly handler: BusinessPartnerPortalFindPaymentMethodByIdHandler) {}

  @Post(':id')
  @HttpCode(200)
  @ApiOperation({ summary: 'Find payment-method by id' })
  @ApiOkResponse({
    description: 'The record has been successfully requested.',
    type: BusinessPartnerPortalPaymentMethodDto,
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
