import { BillerRenderInvoiceDocumentHandler } from '@app/biller/flows';
import { Auth } from '@aurora/decorators';
import { Controller, Get, Param, StreamableFile, UseGuards } from '@nestjs/common';
import { ApiOperation, ApiProduces, ApiTags } from '@nestjs/swagger';
import { Throttle, ThrottlerGuard } from '@nestjs/throttler';

// Same shape as `OAuthCreateTokenController` (`@api/o-auth/flows/controllers`): a modest per-caller
// rate limit on a public endpoint, read from env with a safe default rather than hardcoded, so an
// operator can tune it without a redeploy touching code.
const THROTTLE_LIMIT = Number(process.env.THROTTLE_BILLER_INVOICE_DOCUMENT_LIMIT ?? 20);
const THROTTLE_TTL_MS = Number(process.env.THROTTLE_BILLER_INVOICE_DOCUMENT_TTL_MS ?? 60_000);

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
  @UseGuards(ThrottlerGuard)
  @Throttle({ default: { limit: THROTTLE_LIMIT, ttl: THROTTLE_TTL_MS } })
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
