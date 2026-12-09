/**
 * @aurora-catalyst-generated
 * @source blueprint/business-partner-portal/purchase-invoice-header.module.yaml
 *
 * MANUALLY MAINTAINED — re-apply after regen:
 *  - body is BusinessPartnerPortalReportErpStatusPurchaseInvoiceHeaderDto (`{ id, code }`) and the
 *    operation returns `{ id, erpStatusId, code }`, not the generated update payload.
 *  - @Auth is the own `reportErpStatus` permission, not the generated `update` one.
 *  - @CurrentAccount() forwarded to handlerMeta.currentAccount: the state machine authorizes the
 *    manual transition against the roles of this account and records it in the history row.
 */
import { BusinessPartnerPortalReportErpStatusPurchaseInvoiceHeaderDto } from '@api/business-partner-portal/purchase-invoice-header/index.js';
import { BusinessPartnerPortalReportErpStatusPurchaseInvoiceHeaderHandler } from '@app/business-partner-portal/purchase-invoice-header/index.js';
import { Auth } from '@aurora/decorators/index.js';
import type { AuthenticatedAccount } from '@aurora/modules/authentication/domain/ports/index.js';
import { Auditing, AuditingMeta, CurrentAccount, Timezone } from '@aurorajs.dev/core-back';
import { Body, Controller, HttpCode, Post } from '@nestjs/common';
import { ApiOkResponse, ApiOperation, ApiTags } from '@nestjs/swagger';

@ApiTags('[business-partner-portal] purchase-invoice-header')
@Controller('business-partner-portal/purchase-invoice-header/report-erp-status')
@Auth('businessPartnerPortal.purchaseInvoiceHeader.reportErpStatus')
export class BusinessPartnerPortalReportErpStatusPurchaseInvoiceHeaderController {
  constructor(
    private readonly handler: BusinessPartnerPortalReportErpStatusPurchaseInvoiceHeaderHandler,
  ) {}

  @Post()
  @HttpCode(200)
  @ApiOperation({ summary: 'report the ERP accounting status of a purchase-invoice-header' })
  @ApiOkResponse({
    description: 'The ERP status has been recorded: the invoice id, the state id and its code.',
  })
  async main(
    @Body() payload: BusinessPartnerPortalReportErpStatusPurchaseInvoiceHeaderDto,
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
