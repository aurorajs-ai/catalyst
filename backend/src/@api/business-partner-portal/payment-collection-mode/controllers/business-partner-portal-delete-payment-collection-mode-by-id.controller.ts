/**
 * @aurora-catalyst-generated
 * @source cliter/business-partner-portal/payment-collection-mode.aurora.yaml
 */
import { BusinessPartnerPortalPaymentCollectionModeDto } from '@api/business-partner-portal/payment-collection-mode/index.js';
import { BusinessPartnerPortalDeletePaymentCollectionModeByIdHandler } from '@app/business-partner-portal/payment-collection-mode/index.js';
import { Auth } from '@aurora/decorators/index.js';
import { Auditing, AuditingMeta, QueryStatement, Timezone } from '@aurorajs.dev/core-back';
import { Body, Controller, Delete, Param } from '@nestjs/common';
import { ApiOkResponse, ApiOperation, ApiTags } from '@nestjs/swagger';

@ApiTags('[business-partner-portal] payment-collection-mode')
@Controller('business-partner-portal/payment-collection-mode/delete')
@Auth('businessPartnerPortal.paymentCollectionMode.delete')
export class BusinessPartnerPortalDeletePaymentCollectionModeByIdController {
  constructor(
    private readonly handler: BusinessPartnerPortalDeletePaymentCollectionModeByIdHandler,
  ) {}

  @Delete(':id')
  @ApiOperation({ summary: 'Delete payment-collection-mode by id' })
  @ApiOkResponse({
    description: 'The record has been deleted successfully.',
    type: BusinessPartnerPortalPaymentCollectionModeDto,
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
