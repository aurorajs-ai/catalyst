/**
 * @aurora-catalyst-generated
 * @source blueprint/business-partner-portal/purchase-invoice-header.module.yaml
 */
import {
  BusinessPartnerPortalPurchaseInvoiceHeaderDto,
  BusinessPartnerPortalUpdatePurchaseInvoiceHeaderByIdDto,
} from '@api/business-partner-portal/purchase-invoice-header/index.js';
import { BusinessPartnerPortalUpdatePurchaseInvoiceHeaderByIdHandler } from '@app/business-partner-portal/purchase-invoice-header/index.js';
import { Auth } from '@aurora/decorators/index.js';
// #region customizations
import type { AuthenticatedAccount } from '@aurora/modules/authentication/domain/ports/index.js';
import {
  Auditing,
  AuditingMeta,
  CurrentAccount,
  QueryStatement,
  Timezone,
} from '@aurorajs.dev/core-back';
// #endregion
import { Body, Controller, Put } from '@nestjs/common';
import { ApiOkResponse, ApiOperation, ApiTags } from '@nestjs/swagger';

@ApiTags('[business-partner-portal] purchase-invoice-header')
@Controller('business-partner-portal/purchase-invoice-header/update')
@Auth('businessPartnerPortal.purchaseInvoiceHeader.update')
export class BusinessPartnerPortalUpdatePurchaseInvoiceHeaderByIdController {
  constructor(
    private readonly handler: BusinessPartnerPortalUpdatePurchaseInvoiceHeaderByIdHandler,
  ) {}

  @Put()
  @ApiOperation({ summary: 'Update purchase-invoice-header by id' })
  @ApiOkResponse({
    description: 'The record has been successfully updated.',
    type: BusinessPartnerPortalPurchaseInvoiceHeaderDto,
  })
  async main(
    @Body() payload: BusinessPartnerPortalUpdatePurchaseInvoiceHeaderByIdDto,
    @Body('constraint') constraint?: QueryStatement,
    @Timezone() timezone?: string,
    @Auditing() auditing?: AuditingMeta,
    // #region customizations
    // The user of a manual supplier or legal entity assignment, recorded in its copy trace line.
    @CurrentAccount() currentAccount?: AuthenticatedAccount,
    // #endregion
  ) {
    return await this.handler.main(payload, constraint, {
      // #region customizations
      currentAccount,
      // #endregion
      timezone,
      repositoryOptions: { auditing },
    });
  }
}
