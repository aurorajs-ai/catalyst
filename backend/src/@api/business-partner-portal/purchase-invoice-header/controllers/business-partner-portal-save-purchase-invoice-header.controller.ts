/**
 * @aurora-catalyst-generated
 * @source blueprint/business-partner-portal/purchase-invoice-header.module.yaml
 *
 * MANUALLY MAINTAINED — re-apply after regen:
 *  - body is BusinessPartnerPortalSavePurchaseInvoiceHeaderDto (the whole edited invoice) and the
 *    operation returns the saved invoice, not a boolean.
 *  - the scaffold's `constraint` body key is gone: the save reads one invoice by id.
 *  - @CurrentAccount() forwarded to handlerMeta.currentAccount: the reviewer is the user of the
 *    manual master-data copy recorded in its trace line and of the rules evaluation.
 */
import {
  BusinessPartnerPortalPurchaseInvoiceHeaderDto,
  BusinessPartnerPortalSavePurchaseInvoiceHeaderDto,
} from '@api/business-partner-portal/purchase-invoice-header/index.js';
import { BusinessPartnerPortalSavePurchaseInvoiceHeaderHandler } from '@app/business-partner-portal/purchase-invoice-header/index.js';
import { Auth } from '@aurora/decorators/index.js';
import type { AuthenticatedAccount } from '@aurora/modules/authentication/domain/ports/index.js';
import { Auditing, AuditingMeta, CurrentAccount, Timezone } from '@aurorajs.dev/core-back';
import { Body, Controller, Post } from '@nestjs/common';
import { ApiCreatedResponse, ApiOperation, ApiTags } from '@nestjs/swagger';

@ApiTags('[business-partner-portal] purchase-invoice-header')
@Controller('business-partner-portal/purchase-invoice-header/save')
@Auth('businessPartnerPortal.purchaseInvoiceHeader.update')
export class BusinessPartnerPortalSavePurchaseInvoiceHeaderController {
  constructor(private readonly handler: BusinessPartnerPortalSavePurchaseInvoiceHeaderHandler) {}

  @Post()
  @ApiOperation({ summary: 'save purchase-invoice-header' })
  @ApiCreatedResponse({
    description: 'The invoice has been saved: header, lines, taxes and breakdown.',
    type: BusinessPartnerPortalPurchaseInvoiceHeaderDto,
  })
  async main(
    @Body() payload: BusinessPartnerPortalSavePurchaseInvoiceHeaderDto,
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
