/**
 * @aurora-catalyst-generated
 * @source blueprint/business-partner-portal/partner-payment-method.module.yaml
 */
import { BusinessPartnerPortalPartnerPaymentMethodDto } from '@api/business-partner-portal/partner-payment-method/index.js';
import { BusinessPartnerPortalDeletePartnerPaymentMethodByIdHandler } from '@app/business-partner-portal/partner-payment-method/index.js';
import { Auth } from '@aurora/decorators/index.js';
import { Auditing, AuditingMeta, QueryStatement, Timezone } from '@aurorajs.dev/core-back';
import { Body, Controller, Delete, Param } from '@nestjs/common';
import { ApiOkResponse, ApiOperation, ApiTags } from '@nestjs/swagger';

@ApiTags('[business-partner-portal] partner-payment-method')
@Controller('business-partner-portal/partner-payment-method/delete')
@Auth('businessPartnerPortal.partnerPaymentMethod.delete')
export class BusinessPartnerPortalDeletePartnerPaymentMethodByIdController {
  constructor(
    private readonly handler: BusinessPartnerPortalDeletePartnerPaymentMethodByIdHandler,
  ) {}

  @Delete(':id')
  @ApiOperation({ summary: 'Delete partner-payment-method by id' })
  @ApiOkResponse({
    description: 'The record has been deleted successfully.',
    type: BusinessPartnerPortalPartnerPaymentMethodDto,
  })
  async main(
    @Param('id') id: string,
    @Body('constraint') constraint?: QueryStatement,
    @Timezone() timezone?: string,
    @Auditing() auditing?: AuditingMeta,
  ) {
    return await this.handler.main(id, constraint, {
      timezone,
      repositoryOptions: { auditing },
    });
  }
}
