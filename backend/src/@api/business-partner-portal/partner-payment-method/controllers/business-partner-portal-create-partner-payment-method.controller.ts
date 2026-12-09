/**
 * @aurora-catalyst-generated
 * @source blueprint/business-partner-portal/partner-payment-method.module.yaml
 */
import {
  BusinessPartnerPortalCreatePartnerPaymentMethodDto,
  BusinessPartnerPortalPartnerPaymentMethodDto,
} from '@api/business-partner-portal/partner-payment-method/index.js';
import { BusinessPartnerPortalCreatePartnerPaymentMethodHandler } from '@app/business-partner-portal/partner-payment-method/index.js';
import { Auth } from '@aurora/decorators/index.js';
import { Auditing, AuditingMeta, Timezone } from '@aurorajs.dev/core-back';
import { Body, Controller, Post } from '@nestjs/common';
import { ApiCreatedResponse, ApiOperation, ApiTags } from '@nestjs/swagger';

@ApiTags('[business-partner-portal] partner-payment-method')
@Controller('business-partner-portal/partner-payment-method/create')
@Auth('businessPartnerPortal.partnerPaymentMethod.create')
export class BusinessPartnerPortalCreatePartnerPaymentMethodController {
  constructor(private readonly handler: BusinessPartnerPortalCreatePartnerPaymentMethodHandler) {}

  @Post()
  @ApiOperation({ summary: 'Create partner-payment-method' })
  @ApiCreatedResponse({
    description: 'The record has been successfully created.',
    type: BusinessPartnerPortalPartnerPaymentMethodDto,
  })
  async main(
    @Body() payload: BusinessPartnerPortalCreatePartnerPaymentMethodDto,
    @Timezone() timezone?: string,
    @Auditing() auditing?: AuditingMeta,
  ) {
    return await this.handler.main(payload, {
      timezone,
      repositoryOptions: { auditing },
    });
  }
}
