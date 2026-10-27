// Unit tests for ToolsCreateMailboxHandler — the per-direction rules of the mailbox catalog on
// creation. Decorators run FOR REAL (enum, readOnly and encryption of @ApplySchema); the descriptor
// lookup is a fake whose parser rejects a secret containing "MALFORMED".
import { generateKeyPairSync } from 'node:crypto';
import { mkdtempSync, rmSync, writeFileSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { join } from 'node:path';

import { ToolsCreateMailboxService } from '@app/tools/mailbox/application/create/tools-create-mailbox.service.js';
import { ToolsFindMailboxByIdService } from '@app/tools/mailbox/application/find/tools-find-mailbox-by-id.service.js';
import {
  MAILBOX_READER_ERROR_CODE,
  MailboxCatalogProviders,
  MailboxReaderError,
} from '@aurora/modules/mailbox/index.js';
import { Crypt } from '@aurorajs.dev/core-back';
import { BadRequestException } from '@nestjs/common';
import { EventEmitter2 } from '@nestjs/event-emitter';
import { Test } from '@nestjs/testing';

import { ToolsCreateMailboxHandler } from './tools-create-mailbox.handler.js';

const handlerMeta = { timezone: 'UTC', repositoryOptions: { auditing: null } };
const MAILBOX_ID = 'f47ac10b-58cc-4372-a567-0e02b2c3d479';
const VALID_SECRET = '{"host":"imap.acme.example","port":993}';
const MALFORMED_SECRET = '{"MALFORMED":"SUPER-SECRET-VALUE"}';
const base = { id: MAILBOX_ID, name: 'Supplier invoices', address: 'invoices@acme.example' };

describe('ToolsCreateMailboxHandler', () => {
  let tmpKeysDir: string;
  let previousPublicKeyPath: string | undefined;
  let previousPrivateKeyPath: string | undefined;

  beforeAll(() => {
    previousPublicKeyPath = process.env.OAUTH_PUBLIC_KEY_PATH;
    previousPrivateKeyPath = process.env.OAUTH_PRIVATE_KEY_PATH;

    tmpKeysDir = mkdtempSync(join(tmpdir(), 'aurora-mailbox-create-handler-keys-'));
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

  let handler: ToolsCreateMailboxHandler;
  const eventEmitter = { emit: vi.fn() };
  const createService = { main: vi.fn() };
  const findByIdService = { main: vi.fn() };
  const parseInbound = vi.fn();
  const parseOutbound = vi.fn();
  const providers = { inboundDescriptor: vi.fn(), outboundDescriptor: vi.fn() };

  const rejectMalformed = (secret: string) => {
    if (secret.includes('MALFORMED')) {
      throw new MailboxReaderError(
        MAILBOX_READER_ERROR_CODE.INVALID_CREDENTIALS,
        'Invalid IMAP credentials: "port" must be a TCP port',
      );
    }
  };

  const createdPayload = () => createService.main.mock.calls[0][0] as Record<string, unknown>;

  beforeEach(async () => {
    vi.clearAllMocks();
    parseInbound.mockImplementation(rejectMalformed);
    parseOutbound.mockImplementation(rejectMalformed);
    providers.inboundDescriptor.mockReturnValue({ parse: parseInbound, template: '{}' });
    providers.outboundDescriptor.mockReturnValue({
      parse: parseOutbound,
      template: '{}',
      createTransport: vi.fn(),
    });

    const moduleRef = await Test.createTestingModule({
      providers: [
        ToolsCreateMailboxHandler,
        { provide: EventEmitter2, useValue: eventEmitter },
        { provide: ToolsCreateMailboxService, useValue: createService },
        { provide: ToolsFindMailboxByIdService, useValue: findByIdService },
        { provide: MailboxCatalogProviders, useValue: providers },
      ],
    }).compile();

    handler = moduleRef.get(ToolsCreateMailboxHandler);
  });

  it('creates a mailbox with no direction and sets no status', async () => {
    await handler.main(base, handlerMeta as never);

    expect(createdPayload()).toEqual(base);
  });

  it('rejects an outbound-only provider as inbound, names inboundProvider, and writes nothing', async () => {
    const failure = await handler
      .main(
        { ...base, inboundProvider: 'SMTP', inboundSecret: VALID_SECRET } as never,
        handlerMeta as never,
      )
      .catch((error: unknown) => error);

    expect(failure).toBeInstanceOf(BadRequestException);
    expect(JSON.stringify((failure as BadRequestException).getResponse())).toContain(
      'inboundProvider',
    );
    expect(createService.main).not.toHaveBeenCalled();
  });

  it('rejects an inbound-only provider as outbound, names outboundProvider, and writes nothing', async () => {
    const failure = await handler
      .main(
        { ...base, outboundProvider: 'IMAP', outboundSecret: VALID_SECRET } as never,
        handlerMeta as never,
      )
      .catch((error: unknown) => error);

    expect(failure).toBeInstanceOf(BadRequestException);
    expect(JSON.stringify((failure as BadRequestException).getResponse())).toContain(
      'outboundProvider',
    );
    expect(createService.main).not.toHaveBeenCalled();
  });

  it('rejects a secret without a provider', async () => {
    await expect(
      handler.main({ ...base, outboundSecret: VALID_SECRET }, handlerMeta as never),
    ).rejects.toMatchObject({
      response: {
        translation: 'tools.error.mailboxSecretWithoutProvider',
        placeholders: { direction: 'outbound' },
      },
    });

    expect(createService.main).not.toHaveBeenCalled();
  });

  it('rejects a provider without a secret: a new direction always needs one', async () => {
    await expect(
      handler.main({ ...base, inboundProvider: 'IMAP' } as never, handlerMeta as never),
    ).rejects.toMatchObject({
      response: { translation: 'tools.error.mailboxProviderChangeRequiresSecret' },
    });

    expect(createService.main).not.toHaveBeenCalled();
  });

  it('stores each direction encrypted, validated by its own descriptor, and marks it CONFIGURED', async () => {
    await handler.main(
      {
        ...base,
        inboundProvider: 'IMAP',
        inboundSecret: VALID_SECRET,
        outboundProvider: 'SMTP',
        outboundSecret: VALID_SECRET,
      } as never,
      handlerMeta as never,
    );

    expect(providers.inboundDescriptor).toHaveBeenCalledWith('IMAP');
    expect(providers.outboundDescriptor).toHaveBeenCalledWith('SMTP');
    expect(parseInbound).toHaveBeenCalledWith(VALID_SECRET);
    expect(parseOutbound).toHaveBeenCalledWith(VALID_SECRET);
    const written = createdPayload();
    expect(written.inboundStatus).toBe('CONFIGURED');
    expect(written.outboundStatus).toBe('CONFIGURED');
    expect(written.inboundSecret).not.toBe(VALID_SECRET);
    expect(Crypt.decryptWithAuroraPrivateKey(written.inboundSecret as string)).toBe(VALID_SECRET);
    expect(Crypt.decryptWithAuroraPrivateKey(written.outboundSecret as string)).toBe(VALID_SECRET);
  });

  it('rejects a malformed secret naming the field and never echoing the value, and writes nothing', async () => {
    const failure = await handler
      .main(
        { ...base, inboundProvider: 'IMAP', inboundSecret: MALFORMED_SECRET } as never,
        handlerMeta as never,
      )
      .catch((error: unknown) => error);

    expect(failure).toBeInstanceOf(BadRequestException);
    const body = (failure as BadRequestException).getResponse();
    expect(body).toMatchObject({
      translation: 'tools.error.mailboxSecretInvalid',
      placeholders: { direction: 'inbound' },
    });
    expect(JSON.stringify(body)).toContain('port');
    expect(JSON.stringify(body)).not.toContain('SUPER-SECRET-VALUE');
    expect(createService.main).not.toHaveBeenCalled();
  });

  it('rejects a payload that carries a status', async () => {
    await expect(
      handler.main({ ...base, inboundStatus: 'VERIFIED' } as never, handlerMeta as never),
    ).rejects.toBeInstanceOf(BadRequestException);

    expect(createService.main).not.toHaveBeenCalled();
  });
});
