/**
 * @aurora-catalyst-generated
 * @source blueprint/business-partner-portal/purchase-invoice-header.module.yaml
 *
 * MANUALLY MAINTAINED — re-apply after regen:
 *  - body is BusinessPartnerPortalReleaseHoldPurchaseInvoiceHeaderDto and the operation returns the
 *    invoice.
 *  - @Auth is the own `releaseHold` permission, not the generated `update` one.
 *  - @CurrentAccount() forwarded to handlerMeta.currentAccount: the state machine authorizes the
 *    manual BLOCKED -> APPROVED transition against the roles of this account.
 */
import {
  BusinessPartnerPortalPurchaseInvoiceHeaderDto,
  BusinessPartnerPortalReleaseHoldPurchaseInvoiceHeaderDto,
} from '@api/business-partner-portal/purchase-invoice-header/index.js';
import { BusinessPartnerPortalReleaseHoldPurchaseInvoiceHeaderHandler } from '@app/business-partner-portal/purchase-invoice-header/index.js';
import { Auth } from '@aurora/decorators/index.js';
import type { AuthenticatedAccount } from '@aurora/modules/authentication/domain/ports/index.js';
import { Auditing, AuditingMeta, CurrentAccount, Timezone } from '@aurorajs.dev/core-back';
import { Body, Controller, Post } from '@nestjs/common';
import { ApiCreatedResponse, ApiOperation, ApiTags } from '@nestjs/swagger';

@ApiTags('[business-partner-portal] purchase-invoice-header')
@Controller('business-partner-portal/purchase-invoice-header/release-hold')
@Auth('businessPartnerPortal.purchaseInvoiceHeader.releaseHold')
export class BusinessPartnerPortalReleaseHoldPurchaseInvoiceHeaderController {
  constructor(
    private readonly handler: BusinessPartnerPortalReleaseHoldPurchaseInvoiceHeaderHandler,
  ) {}

  @Post()
  @ApiOperation({ summary: 'release-hold purchase-invoice-header' })
  @ApiCreatedResponse({
    description: 'The held invoice has been released and continues in the flow.',
    type: BusinessPartnerPortalPurchaseInvoiceHeaderDto,
  })
  async main(
    @Body() payload: BusinessPartnerPortalReleaseHoldPurchaseInvoiceHeaderDto,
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
