/**
 * @aurora-catalyst-generated
 * @source blueprint/business-partner-portal/payment-method.module.yaml
 */
import {
  BusinessPartnerPortalCreatePaymentMethodDto,
  BusinessPartnerPortalPaymentMethodDto,
} from '@api/business-partner-portal/payment-method/index.js';
import { BusinessPartnerPortalCreatePaymentMethodHandler } from '@app/business-partner-portal/payment-method/index.js';
import { Auth } from '@aurora/decorators/index.js';
import { Auditing, AuditingMeta, Timezone } from '@aurorajs.dev/core-back';
import { Body, Controller, Post } from '@nestjs/common';
import { ApiCreatedResponse, ApiOperation, ApiTags } from '@nestjs/swagger';

@ApiTags('[business-partner-portal] payment-method')
@Controller('business-partner-portal/payment-method/create')
@Auth('businessPartnerPortal.paymentMethod.create')
export class BusinessPartnerPortalCreatePaymentMethodController {
  constructor(private readonly handler: BusinessPartnerPortalCreatePaymentMethodHandler) {}

  @Post()
  @ApiOperation({ summary: 'Create payment-method' })
  @ApiCreatedResponse({
    description: 'The record has been successfully created.',
    type: BusinessPartnerPortalPaymentMethodDto,
  })
  async main(
    @Body() payload: BusinessPartnerPortalCreatePaymentMethodDto,
    @Timezone() timezone?: string,
    @Auditing() auditing?: AuditingMeta,
  ) {
    return await this.handler.main(payload, {
      timezone,
      repositoryOptions: { auditing },
    });
  }
}
