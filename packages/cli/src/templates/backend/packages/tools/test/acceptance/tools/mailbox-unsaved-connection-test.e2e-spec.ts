/**
 * E2E — the stateless tests of an UNSAVED mailbox secret, inbound and outbound (change
 * `add-tools-unsaved-secret-connection-test`).
 *
 * Boots the real app against the database and drives the real REST/GraphQL transports. Nothing
 * contacts a mail provider: the provider catalog and the reading port are overridden by fakes, and
 * the outbound sender is built with a fake platform mailer, or with none (the real `sendUnsaved`
 * runs on it).
 * The fake parsers reject a secret without `host`; a secret containing `REJECTED` is refused by the
 * fake provider.
 *
 * Scenarios (delta spec `tools-mailbox-catalog`):
 * - inbound: success, rejected credentials, invalid address, malformed secret
 * - outbound: delivered, invalid recipient, `MAILER_DISABLED` when the mailer is off, one-shot
 *   transporter removed
 * - "A stored mailbox keeps its secrets and statuses"
 * - permissions: create or update passes, get only is forbidden
 */

import { BOOTSTRAP_OAUTH_CLIENT_ID } from '@api/o-auth/o-auth-bootstrap.seeder.js';
import { ToolsFindMailboxByIdService } from '@app/tools/mailbox/application/find/tools-find-mailbox-by-id.service.js';
import { ToolsMailboxSenderService } from '@app/tools/mailbox/shared/services/index.js';
import { JWT_SIGNER, type IJwtSigner } from '@aurora/modules/authentication/domain/ports/index.js';
import {
  MAILBOX_READER_ERROR_CODE,
  MailboxCatalogProviders,
  MailboxReaderError,
  MailboxReaderService,
} from '@aurora/modules/mailbox/index.js';
import { DRIZZLE_CONNECTION } from '@aurorajs.dev/core-back';
import { toMailerError } from '@nestjs-modules/mailer';
import { INestApplication } from '@nestjs/common';
import { Test, TestingModule } from '@nestjs/testing';
import { sql } from 'drizzle-orm';
import type { NodePgDatabase } from 'drizzle-orm/node-postgres';
import { generateKeyPairSync, randomUUID } from 'node:crypto';
import { mkdtempSync, rmSync, writeFileSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
import request from 'supertest';
import type { App } from 'supertest/types.js';
import { AppModule } from '../../../src/app.module.js';
import {
  createAccessTokenFixture,
  deleteAccessTokenFixtures,
} from '../authentication/authentication-access-token.fixture.js';

describe('tools/mailbox unsaved connection tests (e2e)', () => {
  let app: INestApplication<App>;
  let appWithoutMailer: INestApplication<App>;
  let db: NodePgDatabase;
  let jwtSigner: IJwtSigner;
  let tmpKeysDir: string;

  const SUFFIX = randomUUID().slice(0, 8);
  // Sentinel that must never come back in a response.
  const PASSWORD = `pw-${SUFFIX}-never-echoed`;
  const ADDRESS = `e2e-unsaved-${SUFFIX}@test.local`;
  const accounts = {
    createOnly: { id: randomUUID(), permissions: ['tools.mailbox.create'], token: '' },
    updateOnly: { id: randomUUID(), permissions: ['tools.mailbox.update'], token: '' },
    getOnly: { id: randomUUID(), permissions: ['tools.mailbox.get'], token: '' },
    saver: { id: randomUUID(), permissions: ['tools.mailbox.create'], token: '' },
  };
  const mailboxIds: string[] = [];

  // Fakes, observable.
  const inboundParse = vi.fn();
  const outboundParse = vi.fn();
  const readerTest = vi.fn();
  const mailer = {
    transports: new Map<string, { rejected: boolean }>(),
    addTransporter: vi.fn(),
    removeTransporter: vi.fn(),
    send: vi.fn(),
  };

  const parseHost = (secret: string) => {
    if (!secret.includes('"host"')) {
      throw new MailboxReaderError(
        MAILBOX_READER_ERROR_CODE.INVALID_CREDENTIALS,
        '"host" is required',
      );
    }
  };

  const secretJson = (overrides: Record<string, unknown> = {}) =>
    JSON.stringify({
      host: `mail-${SUFFIX}.e2e.test`,
      user: 'bot',
      password: PASSWORD,
      ...overrides,
    });
  const MALFORMED = JSON.stringify({ user: 'bot', password: PASSWORD });

  const post = (token: string, path: string, body: Record<string, unknown>, server = app) =>
    request(server.getHttpServer()).post(path).set('Authorization', `Bearer ${token}`).send(body);

  const inbound = (token: string, secret: string, address = ADDRESS) =>
    post(token, '/tools/mailbox/test-unsaved-inbound-connection', {
      provider: 'IMAP',
      secret,
      address,
    });

  const outbound = (
    token: string,
    secret: string,
    { address = ADDRESS, recipient = 'ops@example.com' } = {},
    server = app,
  ) =>
    post(
      token,
      '/tools/mailbox/test-unsaved-outbound-connection',
      { provider: 'SMTP', secret, address, recipient },
      server,
    );

  const graphql = (token: string, query: string) =>
    request(app.getHttpServer())
      .post('/graphql')
      .set('Authorization', `Bearer ${token}`)
      .set('Content-Type', 'application/json')
      .send({ query });

  const countMailboxes = async () => {
    const result = await db.execute<{ n: number }>(
      sql`SELECT COUNT(*)::int AS n FROM tools_mailbox`,
    );
    return result.rows[0].n;
  };

  const storedMailbox = async (id: string) => {
    const result = await db.execute<{
      inbound_secret: string | null;
      inbound_status: string | null;
      outbound_secret: string | null;
      outbound_status: string | null;
    }>(
      sql`SELECT inbound_secret, inbound_status, outbound_secret, outbound_status FROM tools_mailbox WHERE id = ${id}`,
    );
    return result.rows[0];
  };

  const compile = async (withMailer: boolean): Promise<TestingModule> => {
    let builder = Test.createTestingModule({ imports: [AppModule] })
      .overrideProvider(MailboxCatalogProviders)
      .useValue({
        inboundDescriptor: () => ({ parse: inboundParse, template: '{}' }),
        outboundDescriptor: () => ({
          parse: outboundParse,
          template: '{}',
          createTransport: (connection: { secret: string }) => ({
            rejected: connection.secret.includes('REJECTED'),
          }),
        }),
      })
      .overrideProvider(MailboxReaderService)
      .useValue({ testConnection: readerTest });

    // The real sender over a fake platform mailer, or over none: the app itself boots with its
    // mailer on (IAM needs it), so the mailer-less case is built explicitly.
    builder = builder.overrideProvider(ToolsMailboxSenderService).useFactory({
      factory: (find: ToolsFindMailboxByIdService, providers: MailboxCatalogProviders) =>
        new ToolsMailboxSenderService(find, providers, withMailer ? (mailer as never) : undefined),
      inject: [ToolsFindMailboxByIdService, MailboxCatalogProviders],
    });

    return await builder.compile();
  };

  beforeAll(async () => {
    process.env.OAUTH_STRATEGY = 'local-provider';

    tmpKeysDir = mkdtempSync(join(tmpdir(), 'aurora-e2e-mailbox-unsaved-keys-'));
    const { privateKey, publicKey } = generateKeyPairSync('rsa', {
      modulusLength: 2048,
      privateKeyEncoding: { type: 'pkcs1', format: 'pem' },
      publicKeyEncoding: { type: 'spki', format: 'pem' },
    });
    const privateKeyPath = join(tmpKeysDir, 'oauth-private.key');
    const publicKeyPath = join(tmpKeysDir, 'oauth-public.key');
    writeFileSync(privateKeyPath, privateKey);
    writeFileSync(publicKeyPath, publicKey);
    process.env.OAUTH_PRIVATE_KEY_PATH = privateKeyPath;
    process.env.OAUTH_PUBLIC_KEY_PATH = publicKeyPath;

    const moduleRef = await compile(true);
    app = moduleRef.createNestApplication();
    await app.listen(0, '127.0.0.1');

    const moduleWithoutMailer = await compile(false);
    appWithoutMailer = moduleWithoutMailer.createNestApplication();
    await appWithoutMailer.listen(0, '127.0.0.1');

    db = moduleRef.get(DRIZZLE_CONNECTION, { strict: false });
    jwtSigner = moduleRef.get(JWT_SIGNER, { strict: false });

    for (const account of Object.values(accounts)) {
      await db.execute(sql`
        INSERT INTO iam_account (id, type, email, username, is_active, client_id, d_application_codes, d_permissions, d_tenants, created_at)
        VALUES (
          ${account.id}, 'USER', ${`e2e-mb-unsaved-${account.id}@test.local`}, ${`e2e-mb-unsaved-${account.id}`},
          true, ${BOOTSTRAP_OAUTH_CLIENT_ID}, ARRAY[]::varchar[],
          ${JSON.stringify({ all: account.permissions })}::jsonb, ARRAY[]::uuid[], NOW()
        )
      `);
      account.token = (
        await createAccessTokenFixture(db, jwtSigner, { accountId: account.id })
      ).token;
    }
  }, 120_000);

  beforeEach(() => {
    inboundParse.mockReset().mockImplementation(parseHost);
    outboundParse.mockReset().mockImplementation(parseHost);
    readerTest.mockReset().mockImplementation(async (connection: { secret: string }) => {
      if (connection.secret.includes('REJECTED')) {
        throw new MailboxReaderError(
          MAILBOX_READER_ERROR_CODE.INVALID_CREDENTIALS,
          'provider said no',
        );
      }
    });
    mailer.transports.clear();
    mailer.addTransporter
      .mockReset()
      .mockImplementation((name: string, transport: { rejected: boolean }) => {
        mailer.transports.set(name, transport);
      });
    mailer.removeTransporter.mockReset();
    mailer.send.mockReset().mockImplementation(async ({ transporterName }) => {
      if (mailer.transports.get(transporterName)?.rejected) {
        // The shape mailer 4 gives a transport failure: the raw error wrapped, never raw.
        throw toMailerError(
          Object.assign(new Error(`535 ${PASSWORD} rejected`), {
            code: 'EAUTH',
            responseCode: 535,
          }),
        );
      }
    });
  });

  afterAll(async () => {
    if (db) {
      await deleteAccessTokenFixtures(db);
      for (const id of mailboxIds) {
        await db.execute(sql`DELETE FROM tools_mailbox WHERE id = ${id}`);
      }
      for (const account of Object.values(accounts)) {
        await db.execute(sql`DELETE FROM iam_account WHERE id = ${account.id}`);
      }
    }
    delete process.env.OAUTH_STRATEGY;
    delete process.env.OAUTH_PRIVATE_KEY_PATH;
    delete process.env.OAUTH_PUBLIC_KEY_PATH;
    rmSync(tmpKeysDir, { recursive: true, force: true });
    await app?.close();
    await appWithoutMailer?.close();
  }, 60_000);

  describe('inbound', () => {
    it('REST answers success and hands the reader the plaintext secret and the Inbox only', async () => {
      const secret = secretJson();

      const res = await inbound(accounts.createOnly.token, secret);

      expect(res.status).toBe(201);
      expect(res.body).toEqual({ success: true });
      expect(readerTest).toHaveBeenCalledWith({ address: ADDRESS, provider: 'IMAP', secret }, [
        'Inbox',
      ]);
    });

    it('REST answers invalid credentials without leaking the secret', async () => {
      const res = await inbound(
        accounts.createOnly.token,
        secretJson({ password: `REJECTED-${PASSWORD}` }),
      );

      expect(res.body).toEqual({ success: false, errorCode: 'INVALID_CREDENTIALS' });
      expect(JSON.stringify(res.body)).not.toContain(PASSWORD);
    });

    it('GraphQL answers with the same shape', async () => {
      const res = await graphql(
        accounts.createOnly.token,
        `mutation {
          toolsTestUnsavedInboundConnectionMailbox(
            payload: { provider: IMAP, secret: ${JSON.stringify(secretJson())}, address: "${ADDRESS}" }
          ) { success errorCode }
        }`,
      );

      expect(res.body.data.toolsTestUnsavedInboundConnectionMailbox).toEqual({
        success: true,
        errorCode: null,
      });
    });

    it('an invalid address is rejected with a 400 and the provider is not contacted', async () => {
      const res = await inbound(accounts.createOnly.token, secretJson(), 'not-an-address');

      expect(res.status).toBe(400);
      expect(res.body.translation).toBe('tools.error.mailboxInvalidAddress');
      expect(readerTest).not.toHaveBeenCalled();
    });

    it('a malformed secret is a 400 naming the field, echoing no value, without contacting the provider', async () => {
      const res = await inbound(accounts.createOnly.token, MALFORMED);

      expect(res.status).toBe(400);
      expect(res.body.translation).toBe('tools.error.mailboxSecretInvalid');
      expect(res.body.message).toContain('host');
      expect(JSON.stringify(res.body)).not.toContain(PASSWORD);
      expect(readerTest).not.toHaveBeenCalled();
    });
  });

  describe('outbound', () => {
    it('sends one e-mail from the given address through a one-shot transporter that is removed', async () => {
      const res = await outbound(accounts.createOnly.token, secretJson());

      expect(res.status).toBe(201);
      expect(res.body).toEqual({ success: true });
      expect(mailer.send).toHaveBeenCalledTimes(1);
      expect(mailer.send).toHaveBeenCalledWith(
        expect.objectContaining({ from: ADDRESS, to: 'ops@example.com' }),
      );
      const [name] = mailer.addTransporter.mock.calls[0];
      expect(name).toMatch(/^tools-mailbox-unsaved-/);
      expect(mailer.removeTransporter).toHaveBeenCalledWith(name);
    });

    it('answers the failure code and leaks nothing when the provider refuses the credentials', async () => {
      const res = await outbound(
        accounts.createOnly.token,
        secretJson({ password: `REJECTED-${PASSWORD}` }),
      );

      expect(res.body).toEqual({ success: false, errorCode: 'INVALID_CREDENTIALS' });
      expect(JSON.stringify(res.body)).not.toContain(PASSWORD);
      expect(mailer.removeTransporter).toHaveBeenCalledTimes(1);
    });

    it('answers MAILER_DISABLED and sends nothing when the platform mailer is off', async () => {
      const res = await outbound(
        accounts.createOnly.token,
        secretJson(),
        { address: ADDRESS, recipient: 'ops@example.com' },
        appWithoutMailer,
      );

      expect(res.status).toBe(201);
      expect(res.body).toEqual({ success: false, errorCode: 'MAILER_DISABLED' });
      expect(mailer.send).not.toHaveBeenCalled();
    });

    it.each([
      ['recipient', { recipient: 'a@example.com, b@example.com' }, 'mailboxInvalidRecipient'],
      ['address', { address: 'not-an-address' }, 'mailboxInvalidAddress'],
    ])('an invalid %s is rejected with a 400 and nothing is sent', async (_field, extra, key) => {
      const res = await outbound(accounts.createOnly.token, secretJson(), extra);

      expect(res.status).toBe(400);
      expect(res.body.translation).toBe(`tools.error.${key}`);
      expect(mailer.send).not.toHaveBeenCalled();
    });

    it('a malformed secret is a 400 naming the field and nothing is sent', async () => {
      const res = await outbound(accounts.createOnly.token, MALFORMED);

      expect(res.status).toBe(400);
      expect(res.body.message).toContain('host');
      expect(JSON.stringify(res.body)).not.toContain(PASSWORD);
      expect(mailer.send).not.toHaveBeenCalled();
    });
  });

  describe('it writes nothing', () => {
    it('a stored mailbox keeps its secrets and statuses and no row is created', async () => {
      const id = randomUUID();
      mailboxIds.push(id);
      const created = await post(accounts.saver.token, '/tools/mailbox/create', {
        id,
        name: `E2E unsaved ${SUFFIX}`,
        address: `stored-${ADDRESS}`,
        inboundProvider: 'IMAP',
        inboundSecret: secretJson(),
        outboundProvider: 'SMTP',
        outboundSecret: secretJson(),
      });
      expect(created.status).toBe(201);
      await db.execute(
        sql`UPDATE tools_mailbox SET inbound_status = 'VERIFIED', outbound_status = 'VERIFIED' WHERE id = ${id}`,
      );
      const before = await storedMailbox(id);
      const rowsBefore = await countMailboxes();

      // Failing tests must not flip a stored status either.
      const refused = secretJson({ password: `REJECTED-${PASSWORD}` });
      await inbound(accounts.createOnly.token, refused, `stored-${ADDRESS}`);
      await outbound(accounts.createOnly.token, refused, { address: `stored-${ADDRESS}` });

      expect(await storedMailbox(id)).toEqual(before);
      expect(await countMailboxes()).toBe(rowsBefore);
    });
  });

  describe('permissions', () => {
    it.each(['createOnly', 'updateOnly'] as const)(
      'an account with only %s passes',
      async (key) => {
        const res = await inbound(accounts[key].token, secretJson());

        expect(res.status).toBe(201);
      },
    );

    it('an account with only get is forbidden on both endpoints and nothing is tested', async () => {
      const inboundRes = await inbound(accounts.getOnly.token, secretJson());
      const outboundRes = await outbound(accounts.getOnly.token, secretJson());

      expect(inboundRes.status).toBe(403);
      expect(outboundRes.status).toBe(403);
      expect(readerTest).not.toHaveBeenCalled();
      expect(mailer.send).not.toHaveBeenCalled();
    });

    it('an account with only get is forbidden on GraphQL', async () => {
      const res = await graphql(
        accounts.getOnly.token,
        `mutation {
          toolsTestUnsavedOutboundConnectionMailbox(
            payload: { provider: SMTP, secret: ${JSON.stringify(secretJson())}, address: "${ADDRESS}", recipient: "ops@example.com" }
          ) { success errorCode }
        }`,
      );

      expect(res.body.errors[0].extensions.code).toBe('FORBIDDEN');
      expect(res.body.data).toBeNull();
      expect(mailer.send).not.toHaveBeenCalled();
    });
  });
});
