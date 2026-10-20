import { Logger } from '@nestjs/common';

import { BusinessPartnerPortalPurchaseInvoiceHeaderPdfForwarderService } from './business-partner-portal-purchase-invoice-header-pdf-forwarder.service.js';

describe('BusinessPartnerPortalPurchaseInvoiceHeaderPdfForwarderService', () => {
  const file = {
    id: 'file-1',
    originFilename: 'invoice F-1.pdf',
    filename: 'file-1.pdf',
    mimetype: 'application/pdf',
    relativePathSegments: ['supplier-documents', 'tenant-1'],
    containerName: 'private',
    visibility: 'private',
    url: 'unsigned-reference',
  };
  const bytes = Buffer.from('%PDF-original');
  const findSupplierDocumentService = { main: vi.fn() };
  const fileManager = { readFile: vi.fn() };
  const mailerService = { sendMail: vi.fn() };
  const createTraceService = { main: vi.fn() };
  let service: BusinessPartnerPortalPurchaseInvoiceHeaderPdfForwarderService;

  beforeEach(() => {
    vi.clearAllMocks();
    findSupplierDocumentService.main.mockResolvedValue({ id: 'document-1', file });
    fileManager.readFile.mockResolvedValue(bytes);
    mailerService.sendMail.mockResolvedValue(undefined);
    createTraceService.main.mockResolvedValue(undefined);
    service = new BusinessPartnerPortalPurchaseInvoiceHeaderPdfForwarderService(
      findSupplierDocumentService as never,
      fileManager as never,
      mailerService as never,
      createTraceService as never,
    );
  });

  it('looks the document up by the invoice it is linked to', async () => {
    await service.main({
      invoiceId: 'invoice-1',
      recipients: ['a@x.test'],
      accountId: 'account-1',
    });

    expect(findSupplierDocumentService.main).toHaveBeenCalledWith({
      where: { purchaseInvoiceHeaderId: { eq: 'invoice-1' } },
    });
  });

  it('reads the ORIGINAL bytes through the file manager with the stored descriptor, and attaches them untouched', async () => {
    await service.main({
      invoiceId: 'invoice-1',
      recipients: ['a@x.test'],
      accountId: 'account-1',
    });

    expect(fileManager.readFile).toHaveBeenCalledWith({
      filename: 'file-1.pdf',
      relativePathSegments: ['supplier-documents', 'tenant-1'],
      containerName: 'private',
      visibility: 'private',
    });
    const [mail] = mailerService.sendMail.mock.calls[0];
    expect(mail.attachments).toEqual([
      { filename: 'invoice F-1.pdf', content: bytes, contentType: 'application/pdf' },
    ]);
  });

  describe('subject and body', () => {
    const send = (extra: { subject?: string | null; body?: string | null }) =>
      service.main({
        invoiceId: 'invoice-1',
        recipients: ['a@x.test'],
        accountId: 'account-1',
        ...extra,
      });
    const defaults = {
      subject: 'Purchase invoice invoice F-1.pdf',
      text: 'The original document of the purchase invoice is attached: invoice F-1.pdf.',
    };

    it('uses the configured subject and body, and still attaches the original file', async () => {
      await send({ subject: 'Please review', body: 'Details inside.' });

      expect(mailerService.sendMail).toHaveBeenCalledTimes(1);
      const [mail] = mailerService.sendMail.mock.calls[0];
      expect(mail.subject).toBe('Please review');
      expect(mail.text).toBe('Details inside.');
      expect(mail.attachments).toEqual([
        { filename: 'invoice F-1.pdf', content: bytes, contentType: 'application/pdf' },
      ]);
    });

    it('sends a body with line breaks as plain text, unchanged', async () => {
      const body = 'Hello,\n\nThe invoice is attached.\n\nRegards';

      await send({ body });

      const [mail] = mailerService.sendMail.mock.calls[0];

      expect(mail.text).toBe(body);
    });

    it('keeps the current subject and text when neither is informed', async () => {
      await send({});

      expect(mailerService.sendMail).toHaveBeenCalledTimes(1);
      const [mail] = mailerService.sendMail.mock.calls[0];
      expect(mail.subject).toBe(defaults.subject);
      expect(mail.text).toBe(defaults.text);
    });

    it('keeps the current subject and text when they are null', async () => {
      await send({ subject: null, body: null });

      expect(mailerService.sendMail).toHaveBeenCalledTimes(1);
      const [mail] = mailerService.sendMail.mock.calls[0];
      expect(mail.subject).toBe(defaults.subject);
      expect(mail.text).toBe(defaults.text);
    });

    it('replaces each one independently of the other', async () => {
      await send({ subject: 'Only subject' });
      await send({ body: 'Only body' });

      expect(mailerService.sendMail).toHaveBeenCalledTimes(2);
      const [first] = mailerService.sendMail.mock.calls[0];
      const [second] = mailerService.sendMail.mock.calls[1];
      expect([first.subject, first.text]).toEqual(['Only subject', defaults.text]);
      expect([second.subject, second.text]).toEqual([defaults.subject, 'Only body']);
    });
  });

  it('puts no address of the stored file in the mail: no URL, signed or not', async () => {
    await service.main({
      invoiceId: 'invoice-1',
      recipients: ['a@x.test'],
      accountId: 'account-1',
    });

    const [mail] = mailerService.sendMail.mock.calls[0];
    expect(JSON.stringify({ ...mail, attachments: undefined })).not.toContain('unsigned-reference');
    expect(mail.attachments[0]).not.toHaveProperty('path');
    expect(mail.attachments[0]).not.toHaveProperty('href');
  });

  it('sends ONE mail to every recipient of the rule', async () => {
    await service.main({
      invoiceId: 'invoice-1',
      recipients: ['a@x.test', 'b@x.test'],
      accountId: 'account-1',
    });

    expect(mailerService.sendMail).toHaveBeenCalledTimes(1);
    expect(mailerService.sendMail.mock.calls[0][0].to).toEqual(['a@x.test', 'b@x.test']);
  });

  it('sends the mail again on every call: nothing remembers a previous forward', async () => {
    await service.main({
      invoiceId: 'invoice-1',
      recipients: ['a@x.test'],
      accountId: 'account-1',
    });
    await service.main({
      invoiceId: 'invoice-1',
      recipients: ['a@x.test'],
      accountId: 'account-1',
    });

    expect(mailerService.sendMail).toHaveBeenCalledTimes(2);
  });

  it('writes no trace row when the forward succeeds', async () => {
    await service.main({
      invoiceId: 'invoice-1',
      recipients: ['a@x.test'],
      accountId: 'account-1',
    });

    expect(createTraceService.main).not.toHaveBeenCalled();
  });

  it('traces a PDF_FORWARD_FAILED row with the recipients and the cause when the invoice has no supplier document', async () => {
    vi.spyOn(Logger.prototype, 'error').mockImplementation(() => undefined);
    findSupplierDocumentService.main.mockResolvedValue(null);

    await service.main({
      invoiceId: 'invoice-1',
      recipients: ['a@x.test', 'b@x.test'],
      accountId: 'account-1',
    });

    expect(mailerService.sendMail).not.toHaveBeenCalled();
    expect(createTraceService.main).toHaveBeenCalledTimes(1);
    expect(createTraceService.main).toHaveBeenCalledWith({
      id: expect.any(String),
      purchaseInvoiceHeaderId: 'invoice-1',
      eventType: 'PDF_FORWARD_FAILED',
      accountId: 'account-1',
      detail: {
        recipients: ['a@x.test', 'b@x.test'],
        cause: expect.stringContaining('no stored document file'),
      },
    });
  });

  it('traces the same row when the document has no stored file', async () => {
    vi.spyOn(Logger.prototype, 'error').mockImplementation(() => undefined);
    findSupplierDocumentService.main.mockResolvedValue({ id: 'document-1', file: null });

    await service.main({
      invoiceId: 'invoice-2',
      recipients: ['a@x.test'],
      accountId: 'account-1',
    });

    expect(createTraceService.main).toHaveBeenCalledWith(
      expect.objectContaining({
        purchaseInvoiceHeaderId: 'invoice-2',
        eventType: 'PDF_FORWARD_FAILED',
        detail: {
          recipients: ['a@x.test'],
          cause: expect.stringContaining('no stored document file'),
        },
      }),
    );
  });

  it('traces the error message as the cause when the delivery fails', async () => {
    vi.spyOn(Logger.prototype, 'error').mockImplementation(() => undefined);
    mailerService.sendMail.mockRejectedValue(new Error('smtp down'));

    await service.main({
      invoiceId: 'invoice-1',
      recipients: ['a@x.test'],
      accountId: 'account-1',
    });

    expect(createTraceService.main).toHaveBeenCalledTimes(1);
    expect(createTraceService.main).toHaveBeenCalledWith(
      expect.objectContaining({
        purchaseInvoiceHeaderId: 'invoice-1',
        eventType: 'PDF_FORWARD_FAILED',
        accountId: 'account-1',
        detail: { recipients: ['a@x.test'], cause: 'smtp down' },
      }),
    );
  });

  it('traces the error message as the cause when the file read fails', async () => {
    vi.spyOn(Logger.prototype, 'error').mockImplementation(() => undefined);
    fileManager.readFile.mockRejectedValue(new Error('blob gone'));

    await service.main({
      invoiceId: 'invoice-1',
      recipients: ['a@x.test'],
      accountId: 'account-1',
    });

    expect(createTraceService.main).toHaveBeenCalledWith(
      expect.objectContaining({ detail: { recipients: ['a@x.test'], cause: 'blob gone' } }),
    );
  });

  it('does not throw when the trace write itself fails, and logs it', async () => {
    const error = vi.spyOn(Logger.prototype, 'error').mockImplementation(() => undefined);
    mailerService.sendMail.mockRejectedValue(new Error('smtp down'));
    createTraceService.main.mockRejectedValue(new Error('db down'));

    await expect(
      service.main({ invoiceId: 'invoice-1', recipients: ['a@x.test'], accountId: 'account-1' }),
    ).resolves.toBeUndefined();
    expect(error).toHaveBeenCalledWith(expect.stringContaining('db down'));
  });

  it('logs and sends nothing when the invoice has no supplier document', async () => {
    const error = vi.spyOn(Logger.prototype, 'error').mockImplementation(() => undefined);
    findSupplierDocumentService.main.mockResolvedValue(null);

    await expect(
      service.main({ invoiceId: 'invoice-1', recipients: ['a@x.test'], accountId: 'account-1' }),
    ).resolves.toBeUndefined();

    expect(mailerService.sendMail).not.toHaveBeenCalled();
    expect(error).toHaveBeenCalledWith(expect.stringContaining('invoice-1'));
  });

  it('logs and sends nothing when the document has no stored file', async () => {
    const error = vi.spyOn(Logger.prototype, 'error').mockImplementation(() => undefined);
    findSupplierDocumentService.main.mockResolvedValue({ id: 'document-1', file: null });

    await service.main({
      invoiceId: 'invoice-1',
      recipients: ['a@x.test'],
      accountId: 'account-1',
    });

    expect(mailerService.sendMail).not.toHaveBeenCalled();
    expect(error).toHaveBeenCalled();
  });

  it('logs and does not throw when the read or the delivery fails: the evaluation already committed', async () => {
    const error = vi.spyOn(Logger.prototype, 'error').mockImplementation(() => undefined);
    mailerService.sendMail.mockRejectedValue(new Error('smtp down'));

    await expect(
      service.main({ invoiceId: 'invoice-1', recipients: ['a@x.test'], accountId: 'account-1' }),
    ).resolves.toBeUndefined();
    expect(error).toHaveBeenCalledWith(expect.stringContaining('smtp down'));

    fileManager.readFile.mockRejectedValue(new Error('blob gone'));
    await expect(
      service.main({ invoiceId: 'invoice-1', recipients: ['a@x.test'], accountId: 'account-1' }),
    ).resolves.toBeUndefined();
    expect(error).toHaveBeenCalledWith(expect.stringContaining('blob gone'));
  });
});
