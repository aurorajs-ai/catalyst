// Unit tests for ToolsUpdateMailboxByIdHandler — the per-direction rules of the mailbox catalog:
// provider and secret change together, a secret is validated by its descriptor's parser before it
// is stored, and the status is maintained by the server.
//
// Decorators run FOR REAL (no @aurorajs.dev/core-back mock): the enum, readOnly and encryption
// behaviour of @ApplySchema and the Obj.diffAtomic delta are exercised, not assumed. The
// descriptor lookup is a fake whose parser rejects a secret containing "MALFORMED".
import { generateKeyPairSync } from 'node:crypto';
import { mkdtempSync, rmSync, writeFileSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { join } from 'node:path';

import { ToolsFindMailboxByIdService } from '@app/tools/mailbox/application/find/tools-find-mailbox-by-id.service.js';
import { ToolsUpdateMailboxByIdService } from '@app/tools/mailbox/application/update/tools-update-mailbox-by-id.service.js';
import {
  MAILBOX_READER_ERROR_CODE,
  MailboxCatalogProviders,
  MailboxReaderError,
} from '@aurora/modules/mailbox/index.js';
import { Crypt } from '@aurorajs.dev/core-back';
import { BadRequestException, NotFoundException } from '@nestjs/common';
import { EventEmitter2 } from '@nestjs/event-emitter';
import { Test } from '@nestjs/testing';

import { ToolsUpdateMailboxByIdHandler } from './tools-update-mailbox-by-id.handler.js';

const handlerMeta = { timezone: 'UTC', repositoryOptions: { auditing: null } };
const MAILBOX_ID = 'f47ac10b-58cc-4372-a567-0e02b2c3d479';
const VALID_SECRET = '{"host":"imap.acme.example","port":993}';
const OTHER_SECRET = '{"clientId":"c","clientSecret":"s"}';
const MALFORMED_SECRET = '{"MALFORMED":"SUPER-SECRET-VALUE"}';

// What the SERVICE returns (raw, unmasked): the secrets come back as ciphertext, not undefined,
// because the handler reads through findByIdService and bypasses @Format.
const buildPersisted = (overrides: Record<string, unknown> = {}) => ({
  id: MAILBOX_ID,
  name: 'Supplier invoices',
  address: 'invoices@acme.example',
  inboundProvider: null,
  inboundSecret: null,
  inboundStatus: null,
  outboundProvider: null,
  outboundSecret: null,
  outboundStatus: null,
  ...overrides,
});

describe('ToolsUpdateMailboxByIdHandler', () => {
  let tmpKeysDir: string;
  let previousPublicKeyPath: string | undefined;
  let previousPrivateKeyPath: string | undefined;

  beforeAll(() => {
    previousPublicKeyPath = process.env.OAUTH_PUBLIC_KEY_PATH;
    previousPrivateKeyPath = process.env.OAUTH_PRIVATE_KEY_PATH;

    tmpKeysDir = mkdtempSync(join(tmpdir(), 'aurora-mailbox-update-handler-keys-'));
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

  let handler: ToolsUpdateMailboxByIdHandler;
  const eventEmitter = { emit: vi.fn() };
  const updateByIdService = { main: vi.fn() };
  const findByIdService = { main: vi.fn() };
  const parseInbound = vi.fn();
  const parseOutbound = vi.fn();
  const providers = {
    inboundDescriptor: vi.fn(),
    outboundDescriptor: vi.fn(),
  };

  const rejectMalformed = (secret: string) => {
    if (secret.includes('MALFORMED')) {
      throw new MailboxReaderError(
        MAILBOX_READER_ERROR_CODE.INVALID_CREDENTIALS,
        'Invalid IMAP credentials: "port" must be a TCP port',
      );
    }
  };

  const updatedPayload = () => updateByIdService.main.mock.calls[0][0] as Record<string, unknown>;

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
        ToolsUpdateMailboxByIdHandler,
        { provide: EventEmitter2, useValue: eventEmitter },
        { provide: ToolsUpdateMailboxByIdService, useValue: updateByIdService },
        { provide: ToolsFindMailboxByIdService, useValue: findByIdService },
        { provide: MailboxCatalogProviders, useValue: providers },
      ],
    }).compile();

    handler = moduleRef.get(ToolsUpdateMailboxByIdHandler);
  });

  it('rejects an unknown mailbox', async () => {
    findByIdService.main.mockResolvedValue(null);

    await expect(
      handler.main({ id: MAILBOX_ID, name: 'x' }, undefined, handlerMeta as never),
    ).rejects.toBeInstanceOf(NotFoundException);
  });

  it('rejects an outbound-only provider as inbound, names inboundProvider, and writes nothing', async () => {
    findByIdService.main.mockResolvedValue(buildPersisted());

    const failure = await handler
      .main(
        { id: MAILBOX_ID, inboundProvider: 'SMTP', inboundSecret: VALID_SECRET } as never,
        undefined,
        handlerMeta as never,
      )
      .catch((error: unknown) => error);

    expect(failure).toBeInstanceOf(BadRequestException);
    expect(JSON.stringify((failure as BadRequestException).getResponse())).toContain(
      'inboundProvider',
    );
    expect(updateByIdService.main).not.toHaveBeenCalled();
  });

  it('rejects an inbound-only provider as outbound, names outboundProvider, and writes nothing', async () => {
    findByIdService.main.mockResolvedValue(buildPersisted());

    const failure = await handler
      .main(
        { id: MAILBOX_ID, outboundProvider: 'IMAP', outboundSecret: VALID_SECRET } as never,
        undefined,
        handlerMeta as never,
      )
      .catch((error: unknown) => error);

    expect(failure).toBeInstanceOf(BadRequestException);
    expect(JSON.stringify((failure as BadRequestException).getResponse())).toContain(
      'outboundProvider',
    );
    expect(updateByIdService.main).not.toHaveBeenCalled();
  });

  it('rejects a secret that arrives without a provider in the resulting record', async () => {
    findByIdService.main.mockResolvedValue(buildPersisted());

    await expect(
      handler.main(
        { id: MAILBOX_ID, inboundSecret: VALID_SECRET },
        undefined,
        handlerMeta as never,
      ),
    ).rejects.toMatchObject({
      response: { translation: 'tools.error.mailboxSecretWithoutProvider' },
    });

    expect(updateByIdService.main).not.toHaveBeenCalled();
  });

  it('rejects a changed provider without a new secret and keeps the stored direction', async () => {
    findByIdService.main.mockResolvedValue(
      buildPersisted({
        inboundProvider: 'IMAP',
        inboundSecret: 'wrapped:iv:tag:cipher',
        inboundStatus: 'VERIFIED',
      }),
    );

    await expect(
      handler.main(
        { id: MAILBOX_ID, inboundProvider: 'MICROSOFT_365', inboundSecret: '' } as never,
        undefined,
        handlerMeta as never,
      ),
    ).rejects.toMatchObject({
      response: { translation: 'tools.error.mailboxProviderChangeRequiresSecret' },
    });

    expect(updateByIdService.main).not.toHaveBeenCalled();
  });

  it('clears the secret and the status of a direction whose provider is set to null, leaving the other untouched', async () => {
    findByIdService.main.mockResolvedValue(
      buildPersisted({
        inboundProvider: 'IMAP',
        inboundSecret: 'wrapped:iv:tag:cipher',
        inboundStatus: 'VERIFIED',
        outboundProvider: 'SMTP',
        outboundSecret: 'wrapped:iv:tag:other',
        outboundStatus: 'VERIFIED',
      }),
    );

    await handler.main({ id: MAILBOX_ID, outboundProvider: null }, undefined, handlerMeta as never);

    expect(updatedPayload()).toEqual({
      id: MAILBOX_ID,
      outboundProvider: null,
      outboundSecret: null,
      outboundStatus: null,
    });
  });

  it('parses a new secret in its decrypted form with the descriptor of the resulting provider and marks the direction CONFIGURED', async () => {
    findByIdService.main.mockResolvedValue(
      buildPersisted({
        inboundProvider: 'IMAP',
        inboundSecret: 'wrapped:iv:tag:cipher',
        inboundStatus: 'CONNECTION_ERROR',
      }),
    );

    await handler.main(
      { id: MAILBOX_ID, inboundProvider: 'MICROSOFT_365', inboundSecret: OTHER_SECRET } as never,
      undefined,
      handlerMeta as never,
    );

    expect(providers.inboundDescriptor).toHaveBeenCalledWith('MICROSOFT_365');
    expect(parseInbound).toHaveBeenCalledWith(OTHER_SECRET);
    const written = updatedPayload();
    expect(written.inboundStatus).toBe('CONFIGURED');
    expect(written.inboundProvider).toBe('MICROSOFT_365');
    // Stored as ciphertext that decrypts back to what the user typed.
    expect(written.inboundSecret).not.toBe(OTHER_SECRET);
    expect(Crypt.decryptWithAuroraPrivateKey(written.inboundSecret as string)).toBe(OTHER_SECRET);
    expect(written).not.toHaveProperty('outboundStatus');
  });

  it('uses the outbound descriptor for the outbound direction and leaves the inbound status alone', async () => {
    findByIdService.main.mockResolvedValue(
      buildPersisted({
        inboundProvider: 'IMAP',
        inboundSecret: 'wrapped:iv:tag:cipher',
        inboundStatus: 'VERIFIED',
      }),
    );

    await handler.main(
      { id: MAILBOX_ID, outboundProvider: 'SMTP', outboundSecret: VALID_SECRET } as never,
      undefined,
      handlerMeta as never,
    );

    expect(providers.outboundDescriptor).toHaveBeenCalledWith('SMTP');
    expect(parseOutbound).toHaveBeenCalledWith(VALID_SECRET);
    expect(parseInbound).not.toHaveBeenCalled();
    const written = updatedPayload();
    expect(written.outboundStatus).toBe('CONFIGURED');
    expect(written).not.toHaveProperty('inboundStatus');
  });

  it('rejects a malformed secret with a field-naming error that never echoes the secret, and writes nothing', async () => {
    findByIdService.main.mockResolvedValue(
      buildPersisted({ inboundProvider: 'IMAP', inboundSecret: 'wrapped:iv:tag:cipher' }),
    );

    const failure = await handler
      .main({ id: MAILBOX_ID, inboundSecret: MALFORMED_SECRET }, undefined, handlerMeta as never)
      .catch((error: unknown) => error);

    expect(failure).toBeInstanceOf(BadRequestException);
    const body = (failure as BadRequestException).getResponse();
    expect(body).toMatchObject({
      translation: 'tools.error.mailboxSecretInvalid',
      placeholders: { direction: 'inbound' },
    });
    expect(JSON.stringify(body)).toContain('port');
    expect(JSON.stringify(body)).not.toContain('SUPER-SECRET-VALUE');
    expect(updateByIdService.main).not.toHaveBeenCalled();
  });

  it('leaves the stored secret and status untouched when the secret is empty', async () => {
    findByIdService.main.mockResolvedValue(
      buildPersisted({
        inboundProvider: 'IMAP',
        inboundSecret: 'wrapped:iv:tag:cipher',
        inboundStatus: 'VERIFIED',
      }),
    );

    await handler.main(
      { id: MAILBOX_ID, name: 'Renamed', inboundSecret: '', outboundSecret: '' },
      undefined,
      handlerMeta as never,
    );

    expect(updatedPayload()).toEqual({ id: MAILBOX_ID, name: 'Renamed' });
    expect(parseInbound).not.toHaveBeenCalled();
  });

  it('rejects a payload that carries a status, whoever sends it', async () => {
    findByIdService.main.mockResolvedValue(buildPersisted());

    await expect(
      handler.main(
        { id: MAILBOX_ID, inboundStatus: 'VERIFIED' } as never,
        undefined,
        handlerMeta as never,
      ),
    ).rejects.toBeInstanceOf(BadRequestException);

    expect(updateByIdService.main).not.toHaveBeenCalled();
  });

  it('writes only the delta: a key equal to the persisted value is not sent', async () => {
    findByIdService.main.mockResolvedValue(
      buildPersisted({ inboundProvider: 'IMAP', inboundSecret: 'wrapped:iv:tag:cipher' }),
    );

    await handler.main(
      {
        id: MAILBOX_ID,
        name: 'Supplier invoices',
        inboundProvider: 'IMAP',
        address: 'new@acme.example',
      } as never,
      undefined,
      handlerMeta as never,
    );

    expect(updatedPayload()).toEqual({
      id: MAILBOX_ID,
      address: 'new@acme.example',
      inboundStatus: 'CONFIGURED',
    });
  });

  it('resets the verified directions that keep a provider when the address changes', async () => {
    findByIdService.main.mockResolvedValue(
      buildPersisted({
        inboundProvider: 'IMAP',
        inboundSecret: 'wrapped:iv:tag:cipher',
        inboundStatus: 'VERIFIED',
        outboundProvider: 'SMTP',
        outboundSecret: 'wrapped:iv:tag:cipher2',
        outboundStatus: 'VERIFIED',
      }),
    );

    await handler.main(
      { id: MAILBOX_ID, address: 'new@acme.example' } as never,
      undefined,
      handlerMeta as never,
    );

    expect(updatedPayload()).toEqual({
      id: MAILBOX_ID,
      address: 'new@acme.example',
      inboundStatus: 'CONFIGURED',
      outboundStatus: 'CONFIGURED',
    });
  });

  it('keeps the verified directions when the address is sent unchanged', async () => {
    findByIdService.main.mockResolvedValue(
      buildPersisted({
        inboundProvider: 'IMAP',
        inboundSecret: 'wrapped:iv:tag:cipher',
        inboundStatus: 'VERIFIED',
        outboundProvider: 'SMTP',
        outboundSecret: 'wrapped:iv:tag:cipher2',
        outboundStatus: 'VERIFIED',
      }),
    );

    await handler.main(
      { id: MAILBOX_ID, name: 'Renamed', address: 'invoices@acme.example' } as never,
      undefined,
      handlerMeta as never,
    );

    expect(updatedPayload()).toEqual({ id: MAILBOX_ID, name: 'Renamed' });
  });

  it('leaves a direction without provider null when the address changes', async () => {
    findByIdService.main.mockResolvedValue(
      buildPersisted({
        inboundProvider: 'IMAP',
        inboundSecret: 'wrapped:iv:tag:cipher',
        inboundStatus: 'VERIFIED',
      }),
    );

    await handler.main(
      { id: MAILBOX_ID, address: 'new@acme.example' } as never,
      undefined,
      handlerMeta as never,
    );

    expect(updatedPayload()).toEqual({
      id: MAILBOX_ID,
      address: 'new@acme.example',
      inboundStatus: 'CONFIGURED',
    });
  });

  describe('an address change on a tenant-wide credential', () => {
    it.each([
      ['inbound', 'GOOGLE', 'inboundProvider', 'inboundSecret', 'inboundStatus'],
      ['outbound', 'MICROSOFT_365', 'outboundProvider', 'outboundSecret', 'outboundStatus'],
    ])(
      'rejects a changed address on a %s %s direction without a new secret and writes nothing',
      async (direction, provider, providerKey, secretKey, statusKey) => {
        findByIdService.main.mockResolvedValue(
          buildPersisted({
            [providerKey]: provider,
            [secretKey]: 'wrapped:iv:tag:cipher',
            [statusKey]: 'VERIFIED',
          }),
        );

        await expect(
          handler.main(
            { id: MAILBOX_ID, address: 'other@acme.example' } as never,
            undefined,
            handlerMeta as never,
          ),
        ).rejects.toMatchObject({
          response: {
            translation: 'tools.error.mailboxAddressChangeRequiresSecret',
            placeholders: { direction },
          },
        });

        expect(updateByIdService.main).not.toHaveBeenCalled();
      },
    );

    it('rejects the whole update when only one of two directions lacks the new secret', async () => {
      findByIdService.main.mockResolvedValue(
        buildPersisted({
          inboundProvider: 'GOOGLE',
          inboundSecret: 'wrapped:iv:tag:cipher',
          inboundStatus: 'VERIFIED',
          outboundProvider: 'SMTP',
          outboundSecret: 'wrapped:iv:tag:cipher2',
          outboundStatus: 'VERIFIED',
        }),
      );

      await expect(
        handler.main(
          { id: MAILBOX_ID, address: 'other@acme.example' } as never,
          undefined,
          handlerMeta as never,
        ),
      ).rejects.toMatchObject({
        response: { translation: 'tools.error.mailboxAddressChangeRequiresSecret' },
      });

      expect(updateByIdService.main).not.toHaveBeenCalled();
    });

    it('accepts a changed address when the new secret travels with it and marks CONFIGURED', async () => {
      findByIdService.main.mockResolvedValue(
        buildPersisted({
          inboundProvider: 'GOOGLE',
          inboundSecret: 'wrapped:iv:tag:cipher',
          inboundStatus: 'VERIFIED',
        }),
      );

      await handler.main(
        { id: MAILBOX_ID, address: 'other@acme.example', inboundSecret: OTHER_SECRET } as never,
        undefined,
        handlerMeta as never,
      );

      const written = updatedPayload();
      expect(written.address).toBe('other@acme.example');
      expect(written.inboundStatus).toBe('CONFIGURED');
      expect(Crypt.decryptWithAuroraPrivateKey(written.inboundSecret as string)).toBe(
        OTHER_SECRET,
      );
    });

    it('requires no new secret when the address is sent unchanged', async () => {
      findByIdService.main.mockResolvedValue(
        buildPersisted({
          inboundProvider: 'GOOGLE',
          inboundSecret: 'wrapped:iv:tag:cipher',
          inboundStatus: 'VERIFIED',
        }),
      );

      await handler.main(
        { id: MAILBOX_ID, name: 'Renamed', address: 'invoices@acme.example' } as never,
        undefined,
        handlerMeta as never,
      );

      expect(updatedPayload()).toEqual({ id: MAILBOX_ID, name: 'Renamed' });
    });

    it('keeps the stored IMAP and SMTP secrets and resets them to CONFIGURED on an address change', async () => {
      findByIdService.main.mockResolvedValue(
        buildPersisted({
          inboundProvider: 'IMAP',
          inboundSecret: 'wrapped:iv:tag:cipher',
          inboundStatus: 'VERIFIED',
          outboundProvider: 'SMTP',
          outboundSecret: 'wrapped:iv:tag:cipher2',
          outboundStatus: 'VERIFIED',
        }),
      );

      await handler.main(
        { id: MAILBOX_ID, address: 'other@acme.example' } as never,
        undefined,
        handlerMeta as never,
      );

      expect(updatedPayload()).toEqual({
        id: MAILBOX_ID,
        address: 'other@acme.example',
        inboundStatus: 'CONFIGURED',
        outboundStatus: 'CONFIGURED',
      });
    });
  });
});
