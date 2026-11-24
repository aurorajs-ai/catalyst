/**
 * @aurora-catalyst-generated
 * @source blueprint/business-partner-portal/purchase-invoice-header.module.yaml
 *
 * MANUALLY MAINTAINED — re-apply after regen:
 *  - body is BusinessPartnerPortalTransitionPurchaseInvoiceHeaderDto and the operation returns the
 *    invoice.
 *  - @CurrentAccount() forwarded to handlerMeta.currentAccount: the state machine authorizes the
 *    manual transition against the roles of this account.
 */
import {
  BusinessPartnerPortalPurchaseInvoiceHeaderDto,
  BusinessPartnerPortalTransitionPurchaseInvoiceHeaderDto,
} from '@api/business-partner-portal/purchase-invoice-header/index.js';
import { BusinessPartnerPortalTransitionPurchaseInvoiceHeaderHandler } from '@app/business-partner-portal/purchase-invoice-header/index.js';
import { Auth } from '@aurora/decorators/index.js';
import type { AuthenticatedAccount } from '@aurora/modules/authentication/domain/ports/index.js';
import { Auditing, AuditingMeta, CurrentAccount, Timezone } from '@aurorajs.dev/core-back';
import { Body, Controller, Post } from '@nestjs/common';
import { ApiCreatedResponse, ApiOperation, ApiTags } from '@nestjs/swagger';

@ApiTags('[business-partner-portal] purchase-invoice-header')
@Controller('business-partner-portal/purchase-invoice-header/transition')
@Auth('businessPartnerPortal.purchaseInvoiceHeader.update')
export class BusinessPartnerPortalTransitionPurchaseInvoiceHeaderController {
  constructor(
    private readonly handler: BusinessPartnerPortalTransitionPurchaseInvoiceHeaderHandler,
  ) {}

  @Post()
  @ApiOperation({ summary: 'transition purchase-invoice-header' })
  @ApiCreatedResponse({
    description: 'The invoice has been moved to the target state.',
    type: BusinessPartnerPortalPurchaseInvoiceHeaderDto,
  })
  async main(
    @Body() payload: BusinessPartnerPortalTransitionPurchaseInvoiceHeaderDto,
    @CurrentAccount() currentAccount: AuthenticatedAccount,
    @Timezone() timezone?: string,
    @Auditing() auditing?: AuditingMeta,
  ) {
    return await this.handler.main(payload, {
      currentAccount,
      timezone,
      repositoryOptions: { auditing },
    });
  }
}
