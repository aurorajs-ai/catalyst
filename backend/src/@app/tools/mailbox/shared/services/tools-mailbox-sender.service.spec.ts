// The sender builds one provider transport per mailbox from the PERSISTED outbound secret and
// registers it in the platform mailer. Encryption runs for real; the mailer, the repository read
// and the descriptor lookup are fakes.
import { generateKeyPairSync } from 'node:crypto';
import { mkdtempSync, rmSync, writeFileSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { join } from 'node:path';

import { ToolsFindMailboxByIdService } from '@app/tools/mailbox/application/find/tools-find-mailbox-by-id.service.js';
import {
  MAILBOX_READER_ERROR_CODE,
  MailboxCatalogProviders,
  MailboxReaderError,
} from '@aurora/modules/mailbox/index.js';
import { MjmlHandlebarsAdapter } from '@aurora/modules/mailer/index.js';
import { Crypt } from '@aurorajs.dev/core-back';
import { MailerService, TestMailbox } from '@nestjs-modules/mailer';
import { BadRequestException, NotFoundException } from '@nestjs/common';
import { Test } from '@nestjs/testing';

import { ToolsMailboxMailerDisabledException } from '../functions/index.js';
import { ToolsMailboxSenderService } from './tools-mailbox-sender.service.js';

const MAILBOX_ID = 'f47ac10b-58cc-4372-a567-0e02b2c3d479';
const TRANSPORTER = `tools-mailbox-${MAILBOX_ID}`;
const SECRET = '{"host":"smtp.acme.example","password":"TOP-SECRET-PASSWORD"}';
const MAIL = { to: 'ops@example.com', subject: 'Hello', text: 'Body', html: '<p>Body</p>' };

describe('ToolsMailboxSenderService', () => {
  let tmpKeysDir: string;
  let previousPublicKeyPath: string | undefined;
  let previousPrivateKeyPath: string | undefined;

  beforeAll(() => {
    previousPublicKeyPath = process.env.OAUTH_PUBLIC_KEY_PATH;
    previousPrivateKeyPath = process.env.OAUTH_PRIVATE_KEY_PATH;

    tmpKeysDir = mkdtempSync(join(tmpdir(), 'aurora-mailbox-sender-keys-'));
    const { publicKey, privateKey } = generateKeyPairSync('rsa', {
      modulusLength: 2048,
      publicKeyEncoding: { type: 'spki', format: 'pem' },
      privateKeyEncoding: { type: 'pkcs8', format: 'pem' },
    });
    writeFileSync(join(tmpKeysDir, 'oauth-public.key'), publicKey);
    writeFileSync(join(tmpKeysDir, 'oauth-private.key'), privateKey);
    process.env.OAUTH_PUBLIC_KEY_PATH = join(tmpKeysDir, 'oauth-public.key');
    process.env.OAUTH_PRIVATE_KEY_PATH = join(tmpKeysDir, 'oauth-private.key');
  });

  afterAll(() => {
    if (previousPublicKeyPath === undefined) delete process.env.OAUTH_PUBLIC_KEY_PATH;
    else process.env.OAUTH_PUBLIC_KEY_PATH = previousPublicKeyPath;
    if (previousPrivateKeyPath === undefined) delete process.env.OAUTH_PRIVATE_KEY_PATH;
    else process.env.OAUTH_PRIVATE_KEY_PATH = previousPrivateKeyPath;
    rmSync(tmpKeysDir, { recursive: true, force: true });
  });

  const findByIdService = { main: vi.fn() };
  const mailer = { addTransporter: vi.fn(), removeTransporter: vi.fn(), send: vi.fn() };
  const createTransport = vi.fn();
  const providers = { inboundDescriptor: vi.fn(), outboundDescriptor: vi.fn() };

  const persisted = (overrides: Record<string, unknown> = {}) => ({
    id: MAILBOX_ID,
    address: 'invoices@acme.example',
    outboundProvider: 'SMTP',
    outboundSecret: Crypt.encryptWithAuroraPublicKey(SECRET),
    ...overrides,
  });

  const build = async (withMailer = true): Promise<ToolsMailboxSenderService> => {
    const moduleRef = await Test.createTestingModule({
      providers: [
        ToolsMailboxSenderService,
        { provide: ToolsFindMailboxByIdService, useValue: findByIdService },
        { provide: MailboxCatalogProviders, useValue: providers },
        ...(withMailer ? [{ provide: MailerService, useValue: mailer }] : []),
      ],
    }).compile();

    return moduleRef.get(ToolsMailboxSenderService);
  };

  beforeEach(() => {
    vi.clearAllMocks();
    findByIdService.main.mockResolvedValue(persisted());
    createTransport.mockReturnValue({ transport: 'options' });
    providers.outboundDescriptor.mockReturnValue({
      parse: vi.fn(),
      template: '{}',
      createTransport,
    });
    mailer.send.mockResolvedValue({});
  });

  it('always sends from the mailbox address, whatever the caller tries', async () => {
    const sender = await build();

    await sender.send(MAILBOX_ID, { ...MAIL, from: 'ceo@acme.example' } as never);

    expect(mailer.send).toHaveBeenCalledWith(
      expect.objectContaining({
        transporterName: TRANSPORTER,
        from: 'invoices@acme.example',
        to: 'ops@example.com',
        subject: 'Hello',
        text: 'Body',
        html: '<p>Body</p>',
      }),
    );
  });

  it('sends as "name <address>" when the mailbox has a sender name', async () => {
    findByIdService.main.mockResolvedValue(persisted({ senderName: 'Acme Invoices' }));
    const sender = await build();

    await sender.send(MAILBOX_ID, { ...MAIL, from: 'ceo@acme.example' } as never);

    expect(mailer.send).toHaveBeenCalledWith(
      expect.objectContaining({
        from: { name: 'Acme Invoices', address: 'invoices@acme.example' },
      }),
    );
  });

  it.each([null, ''])(
    'sends from the bare address when the sender name is %j',
    async (senderName) => {
      findByIdService.main.mockResolvedValue(persisted({ senderName }));
      const sender = await build();

      await sender.send(MAILBOX_ID, MAIL);

      expect(mailer.send).toHaveBeenCalledWith(
        expect.objectContaining({ from: 'invoices@acme.example' }),
      );
    },
  );

  it('forwards recipients, bodies and attachments', async () => {
    const sender = await build();
    const attachments = [
      { filename: 'a.pdf', content: Buffer.from('pdf'), contentType: 'application/pdf' },
    ];

    await sender.send(MAILBOX_ID, {
      to: ['a@x.com', 'b@x.com'],
      cc: 'c@x.com',
      bcc: 'd@x.com',
      replyTo: 'r@x.com',
      subject: 'S',
      html: '<p>h</p>',
      attachments,
    });

    expect(mailer.send).toHaveBeenCalledWith({
      transporterName: TRANSPORTER,
      from: 'invoices@acme.example',
      to: ['a@x.com', 'b@x.com'],
      cc: 'c@x.com',
      bcc: 'd@x.com',
      replyTo: 'r@x.com',
      subject: 'S',
      html: '<p>h</p>',
      text: undefined,
      attachments,
    });
  });

  it('builds the transport from the decrypted secret once and reuses it', async () => {
    const sender = await build();

    await sender.send(MAILBOX_ID, MAIL);
    await sender.send(MAILBOX_ID, MAIL);

    expect(providers.outboundDescriptor).toHaveBeenCalledWith('SMTP');
    expect(createTransport).toHaveBeenCalledTimes(1);
    expect(createTransport).toHaveBeenCalledWith({
      address: 'invoices@acme.example',
      provider: 'SMTP',
      secret: SECRET,
    });
    expect(mailer.addTransporter).toHaveBeenCalledTimes(1);
    expect(mailer.addTransporter).toHaveBeenCalledWith(TRANSPORTER, { transport: 'options' });
    expect(mailer.removeTransporter).not.toHaveBeenCalled();
    expect(mailer.send).toHaveBeenCalledTimes(2);
  });

  it('replaces the transport when the stored ciphertext changed', async () => {
    const sender = await build();
    await sender.send(MAILBOX_ID, MAIL);

    findByIdService.main.mockResolvedValue(
      persisted({ outboundSecret: Crypt.encryptWithAuroraPublicKey('{"host":"other"}') }),
    );
    await sender.send(MAILBOX_ID, MAIL);

    expect(mailer.removeTransporter).toHaveBeenCalledWith(TRANSPORTER);
    expect(mailer.addTransporter).toHaveBeenCalledTimes(2);
  });

  it('replaces the transport when only the provider changed', async () => {
    const sender = await build();
    const outboundSecret = Crypt.encryptWithAuroraPublicKey(SECRET);
    findByIdService.main.mockResolvedValue(persisted({ outboundSecret }));
    await sender.send(MAILBOX_ID, MAIL);

    findByIdService.main.mockResolvedValue(
      persisted({ outboundSecret, outboundProvider: 'GOOGLE' }),
    );
    await sender.send(MAILBOX_ID, MAIL);

    expect(mailer.removeTransporter).toHaveBeenCalledWith(TRANSPORTER);
    expect(providers.outboundDescriptor).toHaveBeenLastCalledWith('GOOGLE');
    expect(mailer.addTransporter).toHaveBeenCalledTimes(2);
  });

  it('replaces the transport when only the mailbox address changed', async () => {
    const sender = await build();
    const outboundSecret = Crypt.encryptWithAuroraPublicKey(SECRET);
    findByIdService.main.mockResolvedValue(persisted({ outboundSecret }));
    await sender.send(MAILBOX_ID, MAIL);

    findByIdService.main.mockResolvedValue(
      persisted({ outboundSecret, address: 'new@acme.example' }),
    );
    await sender.send(MAILBOX_ID, MAIL);

    expect(mailer.removeTransporter).toHaveBeenCalledWith(TRANSPORTER);
    expect(createTransport).toHaveBeenLastCalledWith(
      expect.objectContaining({ address: 'new@acme.example' }),
    );
    expect(mailer.addTransporter).toHaveBeenCalledTimes(2);
  });

  it('rejects an unknown mailbox without sending', async () => {
    findByIdService.main.mockResolvedValue(null);
    const sender = await build();

    await expect(sender.send(MAILBOX_ID, MAIL)).rejects.toMatchObject({
      response: { translation: 'tools.error.mailboxNotFound' },
    });
    await expect(sender.send(MAILBOX_ID, MAIL)).rejects.toBeInstanceOf(NotFoundException);

    expect(mailer.send).not.toHaveBeenCalled();
  });

  it.each([
    ['no provider', { outboundProvider: null }],
    ['no secret', { outboundSecret: null }],
  ])('rejects a mailbox with %s without sending', async (_label, overrides) => {
    findByIdService.main.mockResolvedValue(persisted(overrides));
    const sender = await build();

    await expect(sender.send(MAILBOX_ID, MAIL)).rejects.toBeInstanceOf(BadRequestException);

    expect(mailer.addTransporter).not.toHaveBeenCalled();
    expect(mailer.send).not.toHaveBeenCalled();
  });

  it('fails visibly when the platform mailer is absent', async () => {
    const sender = await build(false);

    await expect(sender.send(MAILBOX_ID, MAIL)).rejects.toBeInstanceOf(
      ToolsMailboxMailerDisabledException,
    );
    await expect(sender.send(MAILBOX_ID, MAIL)).rejects.toMatchObject({
      response: { translation: 'tools.error.mailboxMailerDisabled' },
    });
  });

  it('reports a secret that cannot be decrypted as invalid credentials without sending', async () => {
    findByIdService.main.mockResolvedValue(persisted({ outboundSecret: 'not:a:valid:ciphertext' }));
    const sender = await build();

    await expect(sender.send(MAILBOX_ID, MAIL)).rejects.toMatchObject({
      code: MAILBOX_READER_ERROR_CODE.INVALID_CREDENTIALS,
    });

    expect(mailer.addTransporter).not.toHaveBeenCalled();
    expect(mailer.send).not.toHaveBeenCalled();
  });

  // The stateless unsaved test: a one-shot transporter under a unique name, never the per-mailbox
  // cache, and no repository read.
  describe('sendUnsaved', () => {
    const CONNECTION = {
      address: 'invoices@acme.example',
      provider: 'SMTP' as const,
      secret: SECRET,
    };
    const unsavedNames = () => mailer.addTransporter.mock.calls.map(([name]) => name as string);

    it('fails visibly when the platform mailer is absent, before building any transport', async () => {
      const sender = await build(false);

      await expect(sender.sendUnsaved(CONNECTION, MAIL)).rejects.toBeInstanceOf(
        ToolsMailboxMailerDisabledException,
      );

      expect(createTransport).not.toHaveBeenCalled();
      expect(findByIdService.main).not.toHaveBeenCalled();
    });

    it('builds the transport from the given connection and sends from the given address', async () => {
      const sender = await build();

      await sender.sendUnsaved(CONNECTION, { ...MAIL, from: 'ceo@acme.example' } as never);

      expect(providers.outboundDescriptor).toHaveBeenCalledWith('SMTP');
      expect(createTransport).toHaveBeenCalledWith(CONNECTION);
      expect(mailer.send).toHaveBeenCalledWith(
        expect.objectContaining({
          transporterName: unsavedNames()[0],
          from: 'invoices@acme.example',
          to: 'ops@example.com',
        }),
      );
      expect(findByIdService.main).not.toHaveBeenCalled();
    });

    it('registers the transporter under a unique name and removes that same name afterwards', async () => {
      const sender = await build();

      await sender.sendUnsaved(CONNECTION, MAIL);
      await sender.sendUnsaved(CONNECTION, MAIL);

      const [first, second] = unsavedNames();
      expect(first).toMatch(/^tools-mailbox-unsaved-/);
      expect(second).not.toBe(first);
      expect(mailer.removeTransporter.mock.calls.map(([name]) => name)).toEqual([first, second]);
    });

    it('removes the transporter also when the send fails', async () => {
      mailer.send.mockRejectedValue(new Error('boom'));
      const sender = await build();

      await sender.sendUnsaved(CONNECTION, MAIL).catch(() => undefined);

      expect(mailer.removeTransporter).toHaveBeenCalledWith(unsavedNames()[0]);
    });

    it('never touches the transporter or the fingerprint of a stored mailbox', async () => {
      const sender = await build();
      await sender.send(MAILBOX_ID, MAIL);

      await sender.sendUnsaved(CONNECTION, MAIL);
      await sender.send(MAILBOX_ID, MAIL);

      expect(mailer.removeTransporter).not.toHaveBeenCalledWith(TRANSPORTER);
      expect(mailer.removeTransporter).toHaveBeenCalledTimes(1);
      // The stored transport was built once and reused: the unsaved send did not invalidate it.
      expect(unsavedNames().filter((name) => name === TRANSPORTER)).toHaveLength(1);
      expect(createTransport).toHaveBeenCalledTimes(2);
    });
  });

  // The platform mailer installs its template compile plugin on every transporter and wraps a
  // transport failure in a typed error (attempt >= 1). The real MailerService, with a TestMailbox
  // as the transport, proves the send goes through it and that the mapping sees what mailer 4
  // really throws; `retry: false` keeps one armed failure from being retried into a success.
  describe('with the real platform mailer', () => {
    let testMailbox: TestMailbox;

    const buildReal = async (): Promise<ToolsMailboxSenderService> => {
      const realMailer = new MailerService(
        {
          transport: new TestMailbox(),
          retry: false,
          template: {
            dir: tmpdir(),
            adapter: new MjmlHandlebarsAdapter({}, { inlineCssEnabled: false }),
          },
        } as never,
        undefined as never,
      );
      const moduleRef = await Test.createTestingModule({
        providers: [
          ToolsMailboxSenderService,
          { provide: ToolsFindMailboxByIdService, useValue: findByIdService },
          { provide: MailboxCatalogProviders, useValue: providers },
          { provide: MailerService, useValue: realMailer },
        ],
      }).compile();

      return moduleRef.get(ToolsMailboxSenderService);
    };

    beforeEach(() => {
      testMailbox = new TestMailbox();
      createTransport.mockReturnValue(testMailbox);
    });

    it('sends a mail that carries an html body', async () => {
      const sender = await buildReal();

      await expect(sender.send(MAILBOX_ID, MAIL)).resolves.toBeUndefined();

      expect(testMailbox.assertSent({ to: 'ops@example.com' }).subject).toBe('Hello');
    });

    // Mailer 4 sends a text-only mail even with a template adapter configured; mailer 2 compiled
    // a template for it and failed.
    it('sends a mail without an html body', async () => {
      const sender = await buildReal();

      await expect(
        sender.send(MAILBOX_ID, { to: MAIL.to, subject: MAIL.subject, text: MAIL.text }),
      ).resolves.toBeUndefined();

      expect(testMailbox.assertSent({ to: 'ops@example.com' }).subject).toBe('Hello');
    });

    // What the transport throws, as the mailer receives it: an SMTP authentication failure shaped
    // like nodemailer's, the port error a provider transport raises, and a refused connection.
    const failures: [string, () => Error, string][] = [
      [
        'an SMTP authentication failure',
        () =>
          Object.assign(new Error('Invalid login: 535 5.7.8 TOP-SECRET-PASSWORD rejected'), {
            code: 'EAUTH',
            responseCode: 535,
            response: '535 5.7.8 TOP-SECRET-PASSWORD rejected',
          }),
        MAILBOX_READER_ERROR_CODE.INVALID_CREDENTIALS,
      ],
      [
        'a refused client secret raised as a port error',
        () =>
          new MailboxReaderError(MAILBOX_READER_ERROR_CODE.INVALID_CREDENTIALS, 'secret refused'),
        MAILBOX_READER_ERROR_CODE.INVALID_CREDENTIALS,
      ],
      [
        'a mailbox the provider cannot reach, raised as a port error',
        () => new MailboxReaderError(MAILBOX_READER_ERROR_CODE.MAILBOX_UNREACHABLE, 'HTTP 403'),
        MAILBOX_READER_ERROR_CODE.MAILBOX_UNREACHABLE,
      ],
      [
        'an unavailable provider raised as a port error',
        () => new MailboxReaderError(MAILBOX_READER_ERROR_CODE.PROVIDER_UNAVAILABLE, 'down'),
        MAILBOX_READER_ERROR_CODE.PROVIDER_UNAVAILABLE,
      ],
      [
        'a refused connection',
        () =>
          Object.assign(new Error('connect ECONNREFUSED TOP-SECRET-PASSWORD'), {
            code: 'ECONNECTION',
          }),
        MAILBOX_READER_ERROR_CODE.PROVIDER_UNAVAILABLE,
      ],
    ];

    describe.each([
      ['send', (sender: ToolsMailboxSenderService) => sender.send(MAILBOX_ID, MAIL)],
      [
        'sendUnsaved',
        (sender: ToolsMailboxSenderService) =>
          sender.sendUnsaved(
            { address: 'invoices@acme.example', provider: 'SMTP', secret: SECRET },
            MAIL,
          ),
      ],
    ])('%s', (_name, run) => {
      it.each(failures)(
        'reports %s as a category with no provider text and no cause',
        async (_label, makeError, expected) => {
          const sender = await buildReal();
          testMailbox.failNext(makeError());

          const failure = await run(sender).catch((error: unknown) => error);

          expect(failure).toBeInstanceOf(MailboxReaderError);
          expect((failure as MailboxReaderError).code).toBe(expected);
          expect((failure as MailboxReaderError).message).not.toContain('TOP-SECRET-PASSWORD');
          expect((failure as MailboxReaderError).cause).toBeUndefined();
        },
      );
    });
  });
});
