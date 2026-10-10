// Real RSA keys and the real Crypt round trip: the function must hand the port the DECRYPTED
// secret, and a ciphertext this server cannot decrypt must not crash the caller.
import { generateKeyPairSync } from 'node:crypto';
import { mkdtempSync, rmSync, writeFileSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { join } from 'node:path';

import { Crypt } from '@aurorajs.dev/core-back';

import {
  BUSINESS_PARTNER_PORTAL_LEGAL_ENTITY_MAILBOX_CONNECTION_STATUS,
  businessPartnerPortalBuildLegalEntityMailboxConnection,
} from './business-partner-portal-legal-entity-mailbox-connection.function.js';

describe('businessPartnerPortalBuildLegalEntityMailboxConnection', () => {
  let tmpKeysDir: string;
  let previousPublicKeyPath: string | undefined;
  let previousPrivateKeyPath: string | undefined;

  beforeAll(() => {
    previousPublicKeyPath = process.env.OAUTH_PUBLIC_KEY_PATH;
    previousPrivateKeyPath = process.env.OAUTH_PRIVATE_KEY_PATH;

    tmpKeysDir = mkdtempSync(join(tmpdir(), 'aurora-mailbox-connection-keys-'));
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

  const SECRET =
    '{"host":"imap.acme.example","port":993,"secure":true,"username":"u","password":"p"}';

  const legalEntity = (overrides: Record<string, unknown> = {}) => ({
    mailboxProvider: 'IMAP',
    mailboxAddress: 'invoices@acme.example',
    mailboxCredentials: Crypt.encryptWithAuroraPublicKey(SECRET),
    ...overrides,
  });

  it('carries the provider, the address and the DECRYPTED secret to the port connection', () => {
    expect(businessPartnerPortalBuildLegalEntityMailboxConnection(legalEntity() as any)).toEqual({
      status: BUSINESS_PARTNER_PORTAL_LEGAL_ENTITY_MAILBOX_CONNECTION_STATUS.READY,
      connection: { provider: 'IMAP', address: 'invoices@acme.example', secret: SECRET },
    });
  });

  it('carries MICROSOFT_365 as such — the provider of the entity, not a default', () => {
    const result = businessPartnerPortalBuildLegalEntityMailboxConnection(
      legalEntity({ mailboxProvider: 'MICROSOFT_365' }) as any,
    );

    expect(result).toMatchObject({ connection: { provider: 'MICROSOFT_365' } });
  });

  it.each([
    ['mailboxProvider', { mailboxProvider: null }],
    ['mailboxAddress', { mailboxAddress: null }],
    ['mailboxCredentials', { mailboxCredentials: null }],
    ['an empty mailboxAddress', { mailboxAddress: '' }],
    ['a provider the port does not know', { mailboxProvider: 'POP3' }],
  ])('reports INCOMPLETE when %s is missing', (_label, overrides) => {
    expect(
      businessPartnerPortalBuildLegalEntityMailboxConnection(legalEntity(overrides) as any),
    ).toEqual({
      status: BUSINESS_PARTNER_PORTAL_LEGAL_ENTITY_MAILBOX_CONNECTION_STATUS.INCOMPLETE,
    });
  });

  it('reports UNDECRYPTABLE — never throws — when the stored secret cannot be decrypted', () => {
    expect(
      businessPartnerPortalBuildLegalEntityMailboxConnection(
        legalEntity({ mailboxCredentials: 'not-a-ciphertext' }) as any,
      ),
    ).toEqual({
      status: BUSINESS_PARTNER_PORTAL_LEGAL_ENTITY_MAILBOX_CONNECTION_STATUS.UNDECRYPTABLE,
    });
  });
});
