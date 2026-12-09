/**
 * @aurora-catalyst-generated
 * @source blueprint/business-partner-portal/payment-method.module.yaml
 */
import {
  BusinessPartnerPortalPaymentMethodDto,
  BusinessPartnerPortalUpdatePaymentMethodByIdDto,
} from '@api/business-partner-portal/payment-method/index.js';
import { BusinessPartnerPortalUpdatePaymentMethodByIdHandler } from '@app/business-partner-portal/payment-method/index.js';
import { Auth } from '@aurora/decorators/index.js';
import { Auditing, AuditingMeta, QueryStatement, Timezone } from '@aurorajs.dev/core-back';
import { Body, Controller, Put } from '@nestjs/common';
import { ApiOkResponse, ApiOperation, ApiTags } from '@nestjs/swagger';

@ApiTags('[business-partner-portal] payment-method')
@Controller('business-partner-portal/payment-method/update')
@Auth('businessPartnerPortal.paymentMethod.update')
export class BusinessPartnerPortalUpdatePaymentMethodByIdController {
  constructor(private readonly handler: BusinessPartnerPortalUpdatePaymentMethodByIdHandler) {}

  @Put()
  @ApiOperation({ summary: 'Update payment-method by id' })
  @ApiOkResponse({
    description: 'The record has been successfully updated.',
    type: BusinessPartnerPortalPaymentMethodDto,
  })
  async main(
    @Body() payload: BusinessPartnerPortalUpdatePaymentMethodByIdDto,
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
