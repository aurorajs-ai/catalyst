import 'reflect-metadata';

// `@aurora/decorators/auth.decorator.ts` imports its two guards from `@aurora/modules`, whose
// barrel transitively pulls in `jwks-rsa` (an ESM package ts-jest cannot transform — the documented
// Jest + @Auth ESM limitation). Faking the guards lets `@Auth(...)`'s REAL `Permissions(...)`
// metadata still apply to the controller below, so the permission assertion stays honest, without
// ever loading the real authentication module chain.
jest.mock('@aurora/modules', () => ({
  AuthenticationJwtGuard: class AuthenticationJwtGuardFake {},
  AuthorizationPermissionsGuard: class AuthorizationPermissionsGuardFake {},
}));

import { NotFoundException, StreamableFile } from '@nestjs/common';

import {
  BillerGetInvoiceDocumentController,
  billerSanitizeContentDispositionFilename,
} from './biller-get-invoice-document.controller';

describe('BillerGetInvoiceDocumentController (transport — pure delegation)', () => {
  let controller: BillerGetInvoiceDocumentController;
  let handler: { main: jest.Mock };

  beforeEach(() => {
    handler = { main: jest.fn() };
    controller = new BillerGetInvoiceDocumentController(handler as never);
  });

  it('returns a StreamableFile with the PDF media type and an attachment disposition naming the invoice number', async () => {
    handler.main.mockResolvedValue({
      filename: 'CI0012081237-0725.pdf',
      buffer: Buffer.from('%PDF-body'),
    });

    const result = await controller.main('invoice-1');

    expect(result).toBeInstanceOf(StreamableFile);
    expect(result.options.type).toBe('application/pdf');
    expect(result.options.disposition).toContain('attachment');
    expect(result.options.disposition).toContain('CI0012081237-0725.pdf');
  });

  it("propagates the handler's not-found for an unknown id, with no body streamed", async () => {
    handler.main.mockRejectedValue(new NotFoundException());

    await expect(controller.main('missing')).rejects.toBeInstanceOf(NotFoundException);
  });

  it('carries the biller.invoice.get permission metadata (@Auth)', () => {
    const permissions = Reflect.getMetadata('permissions', BillerGetInvoiceDocumentController);

    expect(permissions).toEqual(['biller.invoice.get']);
  });

  it('sanitizes a filename carrying a quote or a CR/LF before it reaches Content-Disposition', async () => {
    // `BILLING_INVOICE_NUMBER_FORMAT` is operator-editable at runtime (`tools` key-value config)
    // with no character whitelist — a `"` would break out of the quoted-string, and a CR/LF makes
    // Node's own header setter throw, turning a misconfigured format into a 500 on every download.
    handler.main.mockResolvedValue({
      filename: 'CI"0012\r\n081237-0725.pdf',
      buffer: Buffer.from('%PDF-body'),
    });

    const result = await controller.main('invoice-1');

    expect(result.options.disposition).not.toMatch(/[\r\n]/);
    expect(result.options.disposition).toBe('attachment; filename="CI_0012__081237-0725.pdf"');
  });
});

describe('billerSanitizeContentDispositionFilename', () => {
  it('replaces quotes, backslashes and C0/DEL control characters (incl. CR/LF) with an underscore', () => {
    expect(billerSanitizeContentDispositionFilename('CI"0012\\081237\r\n-0725.pdf')).toBe(
      'CI_0012_081237__-0725.pdf',
    );
  });

  it('leaves an ordinary invoice number filename untouched', () => {
    expect(billerSanitizeContentDispositionFilename('CI0012081237-0725.pdf')).toBe(
      'CI0012081237-0725.pdf',
    );
  });
});
