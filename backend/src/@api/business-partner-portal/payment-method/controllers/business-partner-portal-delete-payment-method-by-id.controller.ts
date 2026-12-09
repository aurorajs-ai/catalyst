/**
 * @aurora-catalyst-generated
 * @source blueprint/business-partner-portal/payment-method.module.yaml
 */
import { BusinessPartnerPortalPaymentMethodDto } from '@api/business-partner-portal/payment-method/index.js';
import { BusinessPartnerPortalDeletePaymentMethodByIdHandler } from '@app/business-partner-portal/payment-method/index.js';
import { Auth } from '@aurora/decorators/index.js';
import { Auditing, AuditingMeta, QueryStatement, Timezone } from '@aurorajs.dev/core-back';
import { Body, Controller, Delete, Param } from '@nestjs/common';
import { ApiOkResponse, ApiOperation, ApiTags } from '@nestjs/swagger';

@ApiTags('[business-partner-portal] payment-method')
@Controller('business-partner-portal/payment-method/delete')
@Auth('businessPartnerPortal.paymentMethod.delete')
export class BusinessPartnerPortalDeletePaymentMethodByIdController {
  constructor(private readonly handler: BusinessPartnerPortalDeletePaymentMethodByIdHandler) {}

  @Delete(':id')
  @ApiOperation({ summary: 'Delete payment-method by id' })
  @ApiOkResponse({
    description: 'The record has been deleted successfully.',
    type: BusinessPartnerPortalPaymentMethodDto,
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
