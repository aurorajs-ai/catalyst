// The collaborators are test doubles, but every assertion is about what the service DECIDES: which
// attachments become documents, what hash and channel each carries, when the mail is moved, and
// who is told when the catalog mailbox rejects its credentials. The `tools` inbound port is a fake
// that answers a resolution, so the connection the reader receives is the one the port resolved.
import { createHash } from 'node:crypto';
import type { Readable } from 'node:stream';

import {
  MAILBOX_READER_ERROR_CODE,
  MailboxReaderError,
  type MailboxAttachment,
  type MailboxMessage,
} from '@aurora/modules/mailbox/index.js';
import { Logger } from '@nestjs/common';

import { BusinessPartnerPortalMailboxIngestionService } from './business-partner-portal-mailbox-ingestion.service.js';
import {
  BUSINESS_PARTNER_PORTAL_MAILBOX_INGESTION_OUTCOME,
  BUSINESS_PARTNER_PORTAL_MAILBOX_PROCESSED_FOLDER,
} from './business-partner-portal-mailbox-ingestion.types.js';

const LEGAL_ENTITY_ID = 'c0a80001-0000-4000-8000-000000000001';
const MAILBOX_ID = 'c0a80002-0000-4000-8000-000000000002';
const CONNECTION = {
  provider: 'IMAP',
  address: 'invoices@acme.example',
  secret: 'resolved-secret',
};

const readStream = async (stream: Readable): Promise<Buffer> => {
  const chunks: Buffer[] = [];
  for await (const chunk of stream) chunks.push(Buffer.from(chunk));
  return Buffer.concat(chunks);
};

const sha256 = (content: Buffer): string => createHash('sha256').update(content).digest('hex');

const attachment = (overrides: Partial<MailboxAttachment> = {}): MailboxAttachment => ({
  attachmentRef: 'att-1',
  name: 'invoice.pdf',
  contentType: 'application/pdf',
  size: 100,
  isInline: false,
  ...overrides,
});

const message = (overrides: Partial<MailboxMessage> = {}): MailboxMessage => ({
  messageRef: 'msg-1',
  internetMessageId: '<1@acme.example>',
  subject: 'Invoice',
  from: 'supplier@example.com',
  receivedAt: new Date('2026-10-09T08:00:00Z'),
  attachments: [attachment()],
  ...overrides,
});

describe('BusinessPartnerPortalMailboxIngestionService', () => {
  // Every collaborator call lands here, in order, so "after" assertions compare real positions.
  const calls: string[] = [];
  let legalEntity: Record<string, unknown> | null;
  let contents: Record<string, Buffer>;
  let existingDocuments: Record<string, unknown>;

  const findLegalEntityByIdService = { main: vi.fn() };
  const getLegalEntitiesService = { main: vi.fn() };
  const findSupplierDocumentService = { main: vi.fn() };
  const receptionService = { main: vi.fn() };
  const noticeNotificationService = { notify: vi.fn() };
  const mailboxReader = {
    listMessages: vi.fn(),
    getAttachmentContent: vi.fn(),
    moveMessage: vi.fn(),
  };
  const mailboxInbound = { resolveConnection: vi.fn(), reportCredentialsRejected: vi.fn() };
  const fileManager = { uploadFiles: vi.fn(), deleteFile: vi.fn() };
  let uploadedStreams: Buffer[];

  let service: BusinessPartnerPortalMailboxIngestionService;

  const buildLegalEntity = (overrides: Record<string, unknown> = {}) => ({
    id: LEGAL_ENTITY_ID,
    isActive: true,
    externalId: '1000',
    mailboxId: MAILBOX_ID,
    ...overrides,
  });

  beforeEach(() => {
    calls.length = 0;
    vi.clearAllMocks();
    vi.spyOn(Logger.prototype, 'log').mockImplementation(() => undefined);
    vi.spyOn(Logger.prototype, 'warn').mockImplementation(() => undefined);
    vi.spyOn(Logger.prototype, 'error').mockImplementation(() => undefined);

    legalEntity = buildLegalEntity();
    contents = { 'att-1': Buffer.from('%PDF-1 first invoice') };
    existingDocuments = {};
    uploadedStreams = [];

    findLegalEntityByIdService.main.mockImplementation(async () => legalEntity);
    mailboxInbound.resolveConnection.mockImplementation(async () => ({
      status: 'READY',
      connection: CONNECTION,
      inboundStatus: 'VERIFIED',
    }));
    mailboxInbound.reportCredentialsRejected.mockImplementation(async () => {
      calls.push('mark-rejected');
      return true;
    });
    getLegalEntitiesService.main.mockImplementation(async () => [{ id: LEGAL_ENTITY_ID }]);
    noticeNotificationService.notify.mockImplementation(
      async ({ legalEntityId }: { legalEntityId: string }) => {
        calls.push(`notice:${legalEntityId}`);
      },
    );
    findSupplierDocumentService.main.mockImplementation(
      async (query: { where: { fileHash: { eq: string } } }) =>
        existingDocuments[query.where.fileHash.eq] ?? null,
    );
    receptionService.main.mockImplementation(async (payload: { fileHash: string }) => {
      calls.push(`document:${payload.fileHash}`);
    });
    mailboxReader.listMessages.mockResolvedValue([message()]);
    mailboxReader.getAttachmentContent.mockImplementation(
      async (_connection: unknown, _messageRef: string, attachmentRef: string) =>
        contents[attachmentRef],
    );
    mailboxReader.moveMessage.mockImplementation(async (_connection, messageRef: string) => {
      calls.push(`move:${messageRef}`);
    });
    fileManager.uploadFiles.mockImplementation(
      async (files: { id: string; file: { stream: Readable; filename: string } }[]) => {
        uploadedStreams.push(await readStream(files[0].file.stream));
        return [
          {
            id: files[0].id,
            filename: `${files[0].id}.pdf`,
            originFilename: files[0].file.filename,
            relativePathSegments: ['stored'],
            visibility: 'private',
            isUploaded: true,
          },
        ];
      },
    );
    fileManager.deleteFile.mockResolvedValue(undefined);

    service = new BusinessPartnerPortalMailboxIngestionService(
      findLegalEntityByIdService as never,
      getLegalEntitiesService as never,
      findSupplierDocumentService as never,
      receptionService as never,
      noticeNotificationService as never,
      mailboxReader as never,
      mailboxInbound as never,
      fileManager as never,
    );
  });

  describe('the connection', () => {
    it('resolves the mailbox the legal entity references and reads the Inbox with the connection the port resolved', async () => {
      await service.ingest(LEGAL_ENTITY_ID);

      expect(mailboxInbound.resolveConnection).toHaveBeenCalledWith(MAILBOX_ID);
      expect(mailboxReader.listMessages).toHaveBeenCalledWith(CONNECTION, 'Inbox');
    });

    it('downloads attachments and moves the mail with that same connection', async () => {
      await service.ingest(LEGAL_ENTITY_ID);

      expect(mailboxReader.getAttachmentContent.mock.calls[0][0]).toBe(CONNECTION);
      expect(mailboxReader.moveMessage.mock.calls[0][0]).toBe(CONNECTION);
    });
  });

  describe('which attachments create a document', () => {
    it('creates a document per PDF, JPG and PNG, and ignores everything else and inline images', async () => {
      contents = {
        pdf: Buffer.from('%PDF pdf'),
        jpg: Buffer.from('jpg bytes'),
        png: Buffer.from('png bytes'),
        zip: Buffer.from('zip bytes'),
        logo: Buffer.from('logo bytes'),
      };
      mailboxReader.listMessages.mockResolvedValue([
        message({
          attachments: [
            attachment({ attachmentRef: 'pdf', name: 'a.pdf', contentType: 'application/pdf' }),
            attachment({ attachmentRef: 'jpg', name: 'b.jpg', contentType: 'image/jpeg' }),
            attachment({ attachmentRef: 'png', name: 'c.png', contentType: 'image/png' }),
            attachment({ attachmentRef: 'zip', name: 'd.zip', contentType: 'application/zip' }),
            attachment({
              attachmentRef: 'logo',
              name: 'logo.png',
              contentType: 'image/png',
              isInline: true,
            }),
          ],
        }),
      ]);

      await service.ingest(LEGAL_ENTITY_ID);

      expect(receptionService.main.mock.calls.map(([payload]) => payload.fileHash)).toEqual([
        sha256(contents.pdf),
        sha256(contents.jpg),
        sha256(contents.png),
      ]);
      // The ignored attachments were never even downloaded.
      expect(mailboxReader.getAttachmentContent.mock.calls.map((call) => call[2])).toEqual([
        'pdf',
        'jpg',
        'png',
      ]);
    });

    it('creates a document for an inline PDF and for an octet-stream attachment named .pdf', async () => {
      contents = {
        inlinePdf: Buffer.from('%PDF inline'),
        binaryPdf: Buffer.from('%PDF binary'),
      };
      mailboxReader.listMessages.mockResolvedValue([
        message({
          attachments: [
            attachment({
              attachmentRef: 'inlinePdf',
              name: 'a.pdf',
              contentType: 'application/pdf',
              isInline: true,
            }),
            attachment({
              attachmentRef: 'binaryPdf',
              name: 'b.PDF',
              contentType: 'application/octet-stream',
            }),
          ],
        }),
      ]);

      await service.ingest(LEGAL_ENTITY_ID);

      expect(receptionService.main.mock.calls.map(([payload]) => payload.fileHash)).toEqual([
        sha256(contents.inlinePdf),
        sha256(contents.binaryPdf),
      ]);
    });

    it('logs each attachment that is not accepted with its mail reference and name, never its content', async () => {
      mailboxReader.listMessages.mockResolvedValue([
        message({
          attachments: [
            attachment({ attachmentRef: 'zip', name: 'd.zip', contentType: 'application/zip' }),
            attachment({
              attachmentRef: 'logo',
              name: 'logo.png',
              contentType: 'image/png',
              isInline: true,
            }),
          ],
        }),
      ]);

      await service.ingest(LEGAL_ENTITY_ID);

      const warnings = vi.mocked(Logger.prototype.warn).mock.calls.map((call) => call.join(' '));
      expect(warnings.filter((w) => w.includes('msg-1') && w.includes('d.zip'))).toHaveLength(1);
      expect(warnings.filter((w) => w.includes('msg-1') && w.includes('logo.png'))).toHaveLength(1);
    });

    it('creates the document received by EMAIL, UPLOADED, for the legal entity, with the SHA-256 of the file', async () => {
      await service.ingest(LEGAL_ENTITY_ID);

      expect(receptionService.main).toHaveBeenCalledTimes(1);
      const payload = receptionService.main.mock.calls[0][0];
      expect(payload).toMatchObject({
        legalEntityId: LEGAL_ENTITY_ID,
        receptionChannel: 'EMAIL',
        status: 'UPLOADED',
        fileHash: sha256(contents['att-1']),
        retryCount: 0,
        isArchived: false,
      });
      expect(payload.id).toEqual(expect.any(String));
      expect(payload.file).toMatchObject({ visibility: 'private', isUploaded: true });
    });

    it('uploads the attachment bytes privately under a server-pinned path and a pinned extension', async () => {
      mailboxReader.listMessages.mockResolvedValue([
        message({
          attachments: [attachment({ name: 'Factura 2026/10.PDF' })],
        }),
      ]);

      await service.ingest(LEGAL_ENTITY_ID);

      const [files, props] = fileManager.uploadFiles.mock.calls[0];
      expect(props).toEqual({ visibility: 'private' });
      expect(uploadedStreams[0]).toEqual(contents['att-1']);
      expect(files[0].file.filename).toBe('Factura 2026_10.pdf');
      expect(files[0].file.mimetype).toBe('application/pdf');
      expect(files[0].relativePathSegments).toEqual([
        'business-partner-portal',
        'supplier-document',
        'legal-entity',
        LEGAL_ENTITY_ID,
      ]);
    });
  });

  describe('size limit (APP_MAX_FILE_SIZE_UPLOADED, the cap of the manual channel)', () => {
    const originalLimit = process.env.APP_MAX_FILE_SIZE_UPLOADED;

    beforeEach(() => {
      process.env.APP_MAX_FILE_SIZE_UPLOADED = '1000';
    });

    afterEach(() => {
      if (originalLimit === undefined) delete process.env.APP_MAX_FILE_SIZE_UPLOADED;
      else process.env.APP_MAX_FILE_SIZE_UPLOADED = originalLimit;
    });

    it('skips an attachment whose DECLARED size exceeds the limit before downloading it, and still moves the mail', async () => {
      mailboxReader.listMessages.mockResolvedValue([
        message({ attachments: [attachment({ size: 1001, name: 'huge.pdf' })] }),
      ]);

      await service.ingest(LEGAL_ENTITY_ID);

      expect(mailboxReader.getAttachmentContent).not.toHaveBeenCalled();
      expect(receptionService.main).not.toHaveBeenCalled();
      expect(fileManager.uploadFiles).not.toHaveBeenCalled();
      expect(calls).toEqual(['move:msg-1']);
      const warning = vi.mocked(Logger.prototype.warn).mock.calls.flat().join(' ');
      expect(warning).toContain('msg-1');
      expect(warning).toContain('huge.pdf');
    });

    it('skips an attachment whose DOWNLOADED content exceeds the limit although it declared less, and still moves the mail', async () => {
      contents = { 'att-1': Buffer.alloc(1001, 1) };
      mailboxReader.listMessages.mockResolvedValue([
        message({ attachments: [attachment({ size: 10 })] }),
      ]);

      await service.ingest(LEGAL_ENTITY_ID);

      expect(mailboxReader.getAttachmentContent).toHaveBeenCalledTimes(1);
      expect(receptionService.main).not.toHaveBeenCalled();
      expect(fileManager.uploadFiles).not.toHaveBeenCalled();
      expect(calls).toEqual(['move:msg-1']);
    });

    it('still ingests the attachments within the limit of the same mail', async () => {
      contents = { big: Buffer.alloc(10), ok: Buffer.from('%PDF ok') };
      mailboxReader.listMessages.mockResolvedValue([
        message({
          attachments: [
            attachment({ attachmentRef: 'big', size: 5000 }),
            attachment({ attachmentRef: 'ok', size: 7 }),
          ],
        }),
      ]);

      await service.ingest(LEGAL_ENTITY_ID);

      expect(receptionService.main).toHaveBeenCalledTimes(1);
      expect(calls).toEqual([`document:${sha256(contents.ok)}`, 'move:msg-1']);
    });

    it('applies no limit when the variable is not a number, like the upload controllers', async () => {
      delete process.env.APP_MAX_FILE_SIZE_UPLOADED;
      mailboxReader.listMessages.mockResolvedValue([
        message({ attachments: [attachment({ size: 999_999_999 })] }),
      ]);

      await service.ingest(LEGAL_ENTITY_ID);

      expect(receptionService.main).toHaveBeenCalledTimes(1);
    });
  });

  describe('duplicates (fileHash)', () => {
    it('looks the hash up across ALL legal entities and creates nothing for a file already received', async () => {
      existingDocuments[sha256(contents['att-1'])] = { id: 'existing-document' };

      await service.ingest(LEGAL_ENTITY_ID);

      expect(findSupplierDocumentService.main).toHaveBeenCalledWith({
        where: { fileHash: { eq: sha256(contents['att-1']) } },
      });
      expect(fileManager.uploadFiles).not.toHaveBeenCalled();
      expect(receptionService.main).not.toHaveBeenCalled();
    });

    it('still moves the mail once its only attachment was a duplicate', async () => {
      existingDocuments[sha256(contents['att-1'])] = { id: 'existing-document' };

      await service.ingest(LEGAL_ENTITY_ID);

      expect(mailboxReader.moveMessage).toHaveBeenCalledWith(
        expect.anything(),
        'msg-1',
        BUSINESS_PARTNER_PORTAL_MAILBOX_PROCESSED_FOLDER,
      );
    });

    it('creates one document when the same file is attached twice to the same mail', async () => {
      contents = { 'att-1': Buffer.from('same bytes'), 'att-2': Buffer.from('same bytes') };
      mailboxReader.listMessages.mockResolvedValue([
        message({
          attachments: [
            attachment({ attachmentRef: 'att-1' }),
            attachment({ attachmentRef: 'att-2' }),
          ],
        }),
      ]);
      // The lookup sees what the first reception persisted.
      receptionService.main.mockImplementation(async (payload: { fileHash: string }) => {
        existingDocuments[payload.fileHash] = { id: 'created' };
      });

      await service.ingest(LEGAL_ENTITY_ID);

      expect(receptionService.main).toHaveBeenCalledTimes(1);
    });
  });

  describe('the mail is processed only after ALL its attachments are saved', () => {
    it('moves the mail to the processed folder AFTER every document, never before', async () => {
      contents = { 'att-1': Buffer.from('%PDF one'), 'att-2': Buffer.from('%PDF two') };
      mailboxReader.listMessages.mockResolvedValue([
        message({
          attachments: [
            attachment({ attachmentRef: 'att-1' }),
            attachment({ attachmentRef: 'att-2' }),
          ],
        }),
      ]);

      await service.ingest(LEGAL_ENTITY_ID);

      expect(calls).toEqual([
        `document:${sha256(contents['att-1'])}`,
        `document:${sha256(contents['att-2'])}`,
        'move:msg-1',
      ]);
      expect(mailboxReader.moveMessage).toHaveBeenCalledWith(
        expect.anything(),
        'msg-1',
        'Inbox/Processed',
      );
    });

    it('does NOT move the mail when a later attachment fails, and reports the failure', async () => {
      contents = { 'att-1': Buffer.from('%PDF one'), 'att-2': Buffer.from('%PDF two') };
      mailboxReader.listMessages.mockResolvedValue([
        message({
          attachments: [
            attachment({ attachmentRef: 'att-1' }),
            attachment({ attachmentRef: 'att-2' }),
          ],
        }),
      ]);
      receptionService.main.mockImplementation(async (payload: { fileHash: string }) => {
        if (payload.fileHash === sha256(contents['att-2'])) throw new Error('database went away');
        calls.push(`document:${payload.fileHash}`);
      });

      await expect(service.ingest(LEGAL_ENTITY_ID)).rejects.toThrow();

      expect(mailboxReader.moveMessage).not.toHaveBeenCalled();
      // The first attachment WAS saved: the next tick finds it as a duplicate instead of repeating it.
      expect(calls).toEqual([`document:${sha256(contents['att-1'])}`]);
    });

    it('deletes the stored file when its document could not be created', async () => {
      receptionService.main.mockRejectedValue(new Error('enqueue failed'));

      await expect(service.ingest(LEGAL_ENTITY_ID)).rejects.toThrow();

      expect(fileManager.deleteFile).toHaveBeenCalledWith({
        filename: expect.any(String),
        relativePathSegments: ['stored'],
        containerName: undefined,
        visibility: 'private',
      });
    });

    it('moves a mail with no accepted attachment, so it is not read again on every tick', async () => {
      mailboxReader.listMessages.mockResolvedValue([
        message({
          attachments: [attachment({ name: 'notes.zip', contentType: 'application/zip' })],
        }),
      ]);

      await service.ingest(LEGAL_ENTITY_ID);

      expect(receptionService.main).not.toHaveBeenCalled();
      expect(calls).toEqual(['move:msg-1']);
    });

    it('keeps ingesting the next mail when one fails, and still reports the job as failed', async () => {
      contents = { 'att-1': Buffer.from('%PDF one'), 'att-2': Buffer.from('%PDF two') };
      mailboxReader.listMessages.mockResolvedValue([
        message({ messageRef: 'bad', attachments: [attachment({ attachmentRef: 'att-1' })] }),
        message({ messageRef: 'good', attachments: [attachment({ attachmentRef: 'att-2' })] }),
      ]);
      mailboxReader.getAttachmentContent.mockImplementation(
        async (_connection: unknown, messageRef: string, attachmentRef: string) => {
          if (messageRef === 'bad') {
            throw new MailboxReaderError(MAILBOX_READER_ERROR_CODE.UNEXPECTED_RESPONSE, 'broken');
          }
          return contents[attachmentRef];
        },
      );

      await expect(service.ingest(LEGAL_ENTITY_ID)).rejects.toThrow(/1 of 2/);

      expect(calls).toEqual([`document:${sha256(contents['att-2'])}`, 'move:good']);
    });
  });

  describe('mailbox that cannot be read', () => {
    it.each([['NOT_CONFIGURED'], ['CONNECTION_ERROR']])(
      'skips silently on %s: no mail read, nothing written, nobody notified',
      async (status) => {
        mailboxInbound.resolveConnection.mockResolvedValue({ status });

        await expect(service.ingest(LEGAL_ENTITY_ID)).resolves.toBe(
          BUSINESS_PARTNER_PORTAL_MAILBOX_INGESTION_OUTCOME.SKIPPED,
        );

        expect(mailboxReader.listMessages).not.toHaveBeenCalled();
        expect(mailboxInbound.reportCredentialsRejected).not.toHaveBeenCalled();
        expect(noticeNotificationService.notify).not.toHaveBeenCalled();
      },
    );
  });

  describe('rejected credentials', () => {
    // The notice goes to the active legal entity of the mailbox (a unique index allows at most one),
    // and only after the report that made the transition answered true: the mark comes first.
    const expectTheLegalEntityOfTheMailboxNotified = (): void => {
      expect(mailboxInbound.reportCredentialsRejected).toHaveBeenCalledTimes(1);
      expect(mailboxInbound.reportCredentialsRejected).toHaveBeenCalledWith(MAILBOX_ID);
      expect(getLegalEntitiesService.main).toHaveBeenCalledWith({
        where: { and: [{ mailboxId: { eq: MAILBOX_ID } }, { isActive: { eq: true } }] },
      });
      expect(noticeNotificationService.notify).toHaveBeenCalledTimes(1);
      expect(noticeNotificationService.notify).toHaveBeenCalledWith({
        legalEntityId: LEGAL_ENTITY_ID,
        noticeType: 'INCOMPLETE_LEGAL_ENTITY_CONFIGURATION',
      });
      expect(calls).toEqual(['mark-rejected', `notice:${LEGAL_ENTITY_ID}`]);
    };

    it('reports the mailbox and notifies the legal entity that uses it when the list is rejected', async () => {
      mailboxReader.listMessages.mockRejectedValue(
        new MailboxReaderError(MAILBOX_READER_ERROR_CODE.INVALID_CREDENTIALS, 'rejected'),
      );

      await expect(service.ingest(LEGAL_ENTITY_ID)).resolves.toBe(
        BUSINESS_PARTNER_PORTAL_MAILBOX_INGESTION_OUTCOME.CONFIGURATION_INCOMPLETE,
      );

      expectTheLegalEntityOfTheMailboxNotified();
      expect(receptionService.main).not.toHaveBeenCalled();
    });

    it('does the same when the credentials are rejected while reading an attachment', async () => {
      mailboxReader.getAttachmentContent.mockRejectedValue(
        new MailboxReaderError(MAILBOX_READER_ERROR_CODE.INVALID_CREDENTIALS, 'token expired'),
      );

      await expect(service.ingest(LEGAL_ENTITY_ID)).resolves.toBe(
        BUSINESS_PARTNER_PORTAL_MAILBOX_INGESTION_OUTCOME.CONFIGURATION_INCOMPLETE,
      );

      expectTheLegalEntityOfTheMailboxNotified();
      expect(mailboxReader.moveMessage).not.toHaveBeenCalled();
    });

    it('treats a secret this server cannot decrypt as rejected credentials, without touching the mailbox', async () => {
      mailboxInbound.resolveConnection.mockResolvedValue({ status: 'UNDECRYPTABLE' });

      await expect(service.ingest(LEGAL_ENTITY_ID)).resolves.toBe(
        BUSINESS_PARTNER_PORTAL_MAILBOX_INGESTION_OUTCOME.CONFIGURATION_INCOMPLETE,
      );

      expectTheLegalEntityOfTheMailboxNotified();
      expect(mailboxReader.listMessages).not.toHaveBeenCalled();
    });

    it('sends no notice when the report did not make the transition (an earlier job already marked it)', async () => {
      mailboxInbound.reportCredentialsRejected.mockResolvedValue(false);
      mailboxReader.listMessages.mockRejectedValue(
        new MailboxReaderError(MAILBOX_READER_ERROR_CODE.INVALID_CREDENTIALS, 'rejected'),
      );

      await expect(service.ingest(LEGAL_ENTITY_ID)).resolves.toBe(
        BUSINESS_PARTNER_PORTAL_MAILBOX_INGESTION_OUTCOME.CONFIGURATION_INCOMPLETE,
      );

      expect(mailboxInbound.reportCredentialsRejected).toHaveBeenCalledWith(MAILBOX_ID);
      expect(getLegalEntitiesService.main).not.toHaveBeenCalled();
      expect(noticeNotificationService.notify).not.toHaveBeenCalled();
    });

    it.each([
      MAILBOX_READER_ERROR_CODE.MAILBOX_UNREACHABLE,
      MAILBOX_READER_ERROR_CODE.PROVIDER_UNAVAILABLE,
      MAILBOX_READER_ERROR_CODE.FOLDER_NOT_FOUND,
    ])(
      'fails the job but writes and notifies nothing on a %s error: a transient failure is not a credential failure',
      async (code) => {
        mailboxReader.listMessages.mockRejectedValue(new MailboxReaderError(code, 'transient'));

        await expect(service.ingest(LEGAL_ENTITY_ID)).rejects.toThrow('transient');

        expect(mailboxInbound.reportCredentialsRejected).not.toHaveBeenCalled();
        expect(noticeNotificationService.notify).not.toHaveBeenCalled();
      },
    );
  });

  describe('legal entities that are not ingested', () => {
    it.each([
      ['does not exist', null],
      ['is inactive', { isActive: false }],
      ['has no externalId', { externalId: null }],
      ['references no mailbox', { mailboxId: null }],
    ])(
      'skips a legal entity that %s without resolving a mailbox, reading or notifying',
      async (_label, overrides) => {
        legalEntity = overrides === null ? null : buildLegalEntity(overrides);

        await expect(service.ingest(LEGAL_ENTITY_ID)).resolves.toBe(
          BUSINESS_PARTNER_PORTAL_MAILBOX_INGESTION_OUTCOME.SKIPPED,
        );

        expect(mailboxInbound.resolveConnection).not.toHaveBeenCalled();
        expect(mailboxReader.listMessages).not.toHaveBeenCalled();
        expect(noticeNotificationService.notify).not.toHaveBeenCalled();
      },
    );
  });

  it('completes without writing anything when the Inbox is empty', async () => {
    mailboxReader.listMessages.mockResolvedValue([]);

    await expect(service.ingest(LEGAL_ENTITY_ID)).resolves.toBe(
      BUSINESS_PARTNER_PORTAL_MAILBOX_INGESTION_OUTCOME.COMPLETED,
    );

    expect(receptionService.main).not.toHaveBeenCalled();
    expect(mailboxReader.moveMessage).not.toHaveBeenCalled();
  });
});
