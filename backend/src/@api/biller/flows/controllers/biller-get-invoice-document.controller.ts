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
 * Runs on the rendered filename before it reaches `Content-Disposition`. `invoice.number` is built
 * from an operator-editable format (`BILLING_INVOICE_NUMBER_FORMAT`, read at runtime from the
 * `tools` key-value config) with no character whitelist: a `"` breaks out of the quoted-string the
 * header wraps it in, and a CR/LF makes Node's own header setter THROW (`ERR_INVALID_CHAR`), turning
 * a misconfigured format into a 500 on every download. Strips exactly the characters that can do
 * either — the invoice-number formats this project actually uses (digits, letters, `-`, `/`, `.`)
 * never need them.
 */
export function billerSanitizeContentDispositionFilename(filename: string): string {
  // eslint-disable-next-line no-control-regex -- deliberately matching C0/DEL control chars, incl. CR/LF
  return filename.replace(/[\x00-\x1f\x7f"\\]/g, '_');
}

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
    const safeFilename = billerSanitizeContentDispositionFilename(filename);

    return new StreamableFile(buffer, {
      type: 'application/pdf',
      disposition: `attachment; filename="${safeFilename}"`,
    });
  }
}
