/**
 * @aurora-catalyst-generated
 * @source blueprint/business-partner-portal/partner-payment-method.module.yaml
 */
import {
  BusinessPartnerPortalPartnerPaymentMethodDto,
  BusinessPartnerPortalUpdatePartnerPaymentMethodByIdDto,
} from '@api/business-partner-portal/partner-payment-method/index.js';
import { BusinessPartnerPortalUpdatePartnerPaymentMethodByIdHandler } from '@app/business-partner-portal/partner-payment-method/index.js';
import { Auth } from '@aurora/decorators/index.js';
import { Auditing, AuditingMeta, QueryStatement, Timezone } from '@aurorajs.dev/core-back';
import { Body, Controller, Put } from '@nestjs/common';
import { ApiOkResponse, ApiOperation, ApiTags } from '@nestjs/swagger';

@ApiTags('[business-partner-portal] partner-payment-method')
@Controller('business-partner-portal/partner-payment-method/update')
@Auth('businessPartnerPortal.partnerPaymentMethod.update')
export class BusinessPartnerPortalUpdatePartnerPaymentMethodByIdController {
  constructor(
    private readonly handler: BusinessPartnerPortalUpdatePartnerPaymentMethodByIdHandler,
  ) {}

  @Put()
  @ApiOperation({ summary: 'Update partner-payment-method by id' })
  @ApiOkResponse({
    description: 'The record has been successfully updated.',
    type: BusinessPartnerPortalPartnerPaymentMethodDto,
  })
  async main(
    @Body() payload: BusinessPartnerPortalUpdatePartnerPaymentMethodByIdDto,
    @Body('constraint') constraint?: QueryStatement,
    @Timezone() timezone?: string,
    @Auditing() auditing?: AuditingMeta,
  ) {
    return await this.handler.main(payload, constraint, {
      timezone,
      repositoryOptions: { auditing },
    });
  }
}
