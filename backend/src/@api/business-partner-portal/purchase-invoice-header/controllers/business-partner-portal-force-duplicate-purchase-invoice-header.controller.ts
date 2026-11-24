/**
 * @aurora-catalyst-generated
 * @source blueprint/business-partner-portal/purchase-invoice-header.module.yaml
 *
 * MANUALLY MAINTAINED — re-apply after regen:
 *  - body is BusinessPartnerPortalForceDuplicatePurchaseInvoiceHeaderDto and the operation returns the
 *    invoice.
 *  - @Auth is the own `forceDuplicate` permission, not the generated `update` one.
 *  - @CurrentAccount() forwarded to handlerMeta.currentAccount: the state machine authorizes the
 *    manual DUPLICATE -> EXTRACTED transition against the roles of this account.
 */
import {
  BusinessPartnerPortalForceDuplicatePurchaseInvoiceHeaderDto,
  BusinessPartnerPortalPurchaseInvoiceHeaderDto,
} from '@api/business-partner-portal/purchase-invoice-header/index.js';
import { BusinessPartnerPortalForceDuplicatePurchaseInvoiceHeaderHandler } from '@app/business-partner-portal/purchase-invoice-header/index.js';
import { Auth } from '@aurora/decorators/index.js';
import type { AuthenticatedAccount } from '@aurora/modules/authentication/domain/ports/index.js';
import { Auditing, AuditingMeta, CurrentAccount, Timezone } from '@aurorajs.dev/core-back';
import { Body, Controller, Post } from '@nestjs/common';
import { ApiCreatedResponse, ApiOperation, ApiTags } from '@nestjs/swagger';

@ApiTags('[business-partner-portal] purchase-invoice-header')
@Controller('business-partner-portal/purchase-invoice-header/force-duplicate')
@Auth('businessPartnerPortal.purchaseInvoiceHeader.forceDuplicate')
export class BusinessPartnerPortalForceDuplicatePurchaseInvoiceHeaderController {
  constructor(
    private readonly handler: BusinessPartnerPortalForceDuplicatePurchaseInvoiceHeaderHandler,
  ) {}

  @Post()
  @ApiOperation({ summary: 'force-duplicate purchase-invoice-header' })
  @ApiCreatedResponse({
    description:
      'The invoice has been forced out of the duplicate state and continues in the flow.',
    type: BusinessPartnerPortalPurchaseInvoiceHeaderDto,
  })
  async main(
    @Body() payload: BusinessPartnerPortalForceDuplicatePurchaseInvoiceHeaderDto,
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
