/**
 * @aurora-catalyst-generated
 * @source cliter/business-partner-portal/purchase-invoice-header.aurora.yaml
 *
 * MANUALLY MAINTAINED — re-apply after regen:
 *  - GET with the invoice id in the path (`ParseUUIDPipe`) instead of the generated query body.
 *  - @Auth is the own `downloadSupplierDocument` permission, not the generated `get` one.
 *  - The response is the file itself (`StreamableFile`), with the security headers of the private
 *    file route of storage-account.
 */
import { BusinessPartnerPortalDownloadSupplierDocumentPurchaseInvoiceHeaderHandler } from '@app/business-partner-portal/purchase-invoice-header/index.js';
import { businessPartnerPortalBuildAttachmentContentDisposition } from '@app/business-partner-portal/purchase-invoice-header/shared/functions/business-partner-portal-build-attachment-content-disposition.function.js';
import { Auth } from '@aurora/decorators/index.js';
import {
  Controller,
  Get,
  Header,
  HttpCode,
  Param,
  ParseUUIDPipe,
  StreamableFile,
} from '@nestjs/common';
import { ApiOkResponse, ApiOperation, ApiTags } from '@nestjs/swagger';

@ApiTags('[business-partner-portal] purchase-invoice-header')
@Controller('business-partner-portal/purchase-invoice-header/download-supplier-document')
@Auth('businessPartnerPortal.purchaseInvoiceHeader.downloadSupplierDocument')
export class BusinessPartnerPortalDownloadSupplierDocumentPurchaseInvoiceHeaderController {
  constructor(
    private readonly handler: BusinessPartnerPortalDownloadSupplierDocumentPurchaseInvoiceHeaderHandler,
  ) {}

  // Stored content is never trusted as active: `script-src 'none'` keeps an uploaded file from
  // running script in the backend origin and `nosniff` keeps the browser on the declared type.
  @Get(':id')
  @HttpCode(200)
  @Header('Content-Security-Policy', "script-src 'none'")
  @Header('X-Content-Type-Options', 'nosniff')
  @ApiOperation({ summary: 'download the supplier document file of a purchase-invoice-header' })
  @ApiOkResponse({ description: 'The file of the supplier document linked to the invoice.' })
  async main(@Param('id', ParseUUIDPipe) id: string): Promise<StreamableFile> {
    const { content, mimetype, originFilename } = await this.handler.main(id);

    return new StreamableFile(content, {
      type: mimetype,
      disposition: businessPartnerPortalBuildAttachmentContentDisposition(originFilename),
      length: content.length,
    });
  }
}
