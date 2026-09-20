/**
 * @aurora-catalyst-generated
 * @source cliter/business-partner-portal/payment-collection-mode.aurora.yaml
 */
import {
  BusinessPartnerPortalPaymentCollectionModeDto,
  BusinessPartnerPortalUpdatePaymentCollectionModeByIdDto,
} from '@api/business-partner-portal/payment-collection-mode/index.js';
import { BusinessPartnerPortalUpdatePaymentCollectionModeByIdHandler } from '@app/business-partner-portal/payment-collection-mode/index.js';
import { Auth } from '@aurora/decorators/index.js';
import { Auditing, AuditingMeta, QueryStatement, Timezone } from '@aurorajs.dev/core-back';
import { Body, Controller, Put } from '@nestjs/common';
import { ApiOkResponse, ApiOperation, ApiTags } from '@nestjs/swagger';

@ApiTags('[business-partner-portal] payment-collection-mode')
@Controller('business-partner-portal/payment-collection-mode/update')
@Auth('businessPartnerPortal.paymentCollectionMode.update')
export class BusinessPartnerPortalUpdatePaymentCollectionModeByIdController {
  constructor(
    private readonly handler: BusinessPartnerPortalUpdatePaymentCollectionModeByIdHandler,
  ) {}

  @Put()
  @ApiOperation({ summary: 'Update payment-collection-mode by id' })
  @ApiOkResponse({
    description: 'The record has been successfully updated.',
    type: BusinessPartnerPortalPaymentCollectionModeDto,
  })
  async main(
    @Body() payload: BusinessPartnerPortalUpdatePaymentCollectionModeByIdDto,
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
