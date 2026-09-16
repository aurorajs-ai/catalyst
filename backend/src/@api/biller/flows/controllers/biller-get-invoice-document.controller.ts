import { BillerRenderInvoiceDocumentHandler } from '@app/biller/flows';
import { Auth } from '@aurora/decorators';
import { Controller, Get, Param, StreamableFile } from '@nestjs/common';
import { ApiOperation, ApiProduces, ApiTags } from '@nestjs/swagger';

/**
 * Authenticated download of an invoice's rendered PDF (design D3/D4). NOT a signed URL — the only
 * other download route in the repository is signature-authorized because an `<img src>` cannot
 * carry a bearer token; a panel click can, and this document carries the customer's bank account,
 * tax identifier and postal address. Reuses `biller.invoice.get`: reading an invoice's own document
 * is a read of that invoice, and a fresh permission would 403 every operator until assigned by hand
 * (design D4).
 */
@ApiTags('[biller] invoice-document')
@Controller('biller/invoice-document')
@Auth('biller.invoice.get')
export class BillerGetInvoiceDocumentController {
  constructor(private readonly handler: BillerRenderInvoiceDocumentHandler) {}

  @Get(':id')
  @ApiOperation({ summary: 'Download an invoice document as PDF' })
  @ApiProduces('application/pdf')
  async main(@Param('id') id: string): Promise<StreamableFile> {
    const { filename, buffer } = await this.handler.main(id);

    return new StreamableFile(buffer, {
      type: 'application/pdf',
      disposition: `attachment; filename="${filename}"`,
    });
  }
}
