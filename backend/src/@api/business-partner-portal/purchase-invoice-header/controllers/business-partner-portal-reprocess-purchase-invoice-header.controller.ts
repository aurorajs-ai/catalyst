/**
 * @aurora-catalyst-generated
 * @source blueprint/business-partner-portal/purchase-invoice-header.module.yaml
 *
 * MANUALLY MAINTAINED — re-apply after regen:
 *  - body is BusinessPartnerPortalReprocessPurchaseInvoiceHeaderDto and the operation returns the
 *    invoice.
 *  - @Auth is the own `reprocess` permission, not the generated `update` one.
 *  - @CurrentAccount() forwarded to handlerMeta.currentAccount: the state machine authorizes the
 *    manual transition the operation picks against the roles of this account.
 */
import {
  BusinessPartnerPortalPurchaseInvoiceHeaderDto,
  BusinessPartnerPortalReprocessPurchaseInvoiceHeaderDto,
} from '@api/business-partner-portal/purchase-invoice-header/index.js';
import { BusinessPartnerPortalReprocessPurchaseInvoiceHeaderHandler } from '@app/business-partner-portal/purchase-invoice-header/index.js';
import { Auth } from '@aurora/decorators/index.js';
import type { AuthenticatedAccount } from '@aurora/modules/authentication/domain/ports/index.js';
import { Auditing, AuditingMeta, CurrentAccount, Timezone } from '@aurorajs.dev/core-back';
import { Body, Controller, Post } from '@nestjs/common';
import { ApiCreatedResponse, ApiOperation, ApiTags } from '@nestjs/swagger';

/**
 * @rule BR-BPP-PURCHASE-INVOICE-HEADER-056
 */
@ApiTags('[business-partner-portal] purchase-invoice-header')
@Controller('business-partner-portal/purchase-invoice-header/reprocess')
@Auth('businessPartnerPortal.purchaseInvoiceHeader.reprocess')
export class BusinessPartnerPortalReprocessPurchaseInvoiceHeaderController {
  constructor(
    private readonly handler: BusinessPartnerPortalReprocessPurchaseInvoiceHeaderHandler,
  ) {}

  @Post()
  @ApiOperation({ summary: 'reprocess purchase-invoice-header' })
  @ApiCreatedResponse({
    description: 'The invoice has been sent through the flow again.',
    type: BusinessPartnerPortalPurchaseInvoiceHeaderDto,
  })
  async main(
    @Body() payload: BusinessPartnerPortalReprocessPurchaseInvoiceHeaderDto,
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
