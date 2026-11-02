// Mock bcrypt.compare so tests can use plaintext-vs-plaintext fixtures.
// The real bcrypt.compare(plaintext, hash) would always fail with plaintext stored.
// Stubbing it to return true only when presented value equals stored value preserves
// the test semantics (match / mismatch) without requiring real hashes in fixtures.
vi.mock('bcrypt', () => ({
  compare: vi.fn((presented: string, stored: string) => Promise.resolve(presented === stored)),
}));

import {
  OAuthApplicationTokenEndpointAuthMethodEnum,
  OAuthClientGrantTypeEnum,
} from '@api/graphql.js';
import { BadRequestException, InternalServerErrorException, Logger } from '@nestjs/common';
import type { Mock } from 'vitest';
import {
  InvalidClientError,
  InvalidRequestError,
  UnauthorizedClientError,
} from '../../flows/domain/errors/index.js';
import { type OAuthFindApplicationPort } from './o-auth-authenticate-application.function.js';
import {
  oAuthResolveApplicationClient,
  oAuthResolveApplicationClientWithoutSecret,
  oAuthSelectApplicationClient,
} from './o-auth-resolve-application-client.function.js';

const APPLICATION_CODE = 'aurora';
const APPLICATION_SECRET = 'top-secret-12345';
const CLIENT_ID = 'cli-1111-1111-1111-111111111111';

const buildApplication = (overrides: Record<string, unknown> = {}) => ({
  id: 'app-1111-1111-1111-111111111111',
  code: APPLICATION_CODE,
  secret: APPLICATION_SECRET,
  tokenEndpointAuthMethod: OAuthApplicationTokenEndpointAuthMethodEnum.CLIENT_SECRET_BASIC,
  clients: [{ id: CLIENT_ID, grantType: 'AUTHORIZATION_CODE', isActive: true }],
  ...overrides,
});

const buildFind = (impl: Mock): OAuthFindApplicationPort => ({ main: impl });

const args = (overrides: Partial<Parameters<typeof oAuthResolveApplicationClient>[1]> = {}) => ({
  clientId: APPLICATION_CODE,
  clientSecret: APPLICATION_SECRET as string | null,
  clientAuthMethod: 'basic' as 'basic' | 'none',
  grantType: OAuthClientGrantTypeEnum.AUTHORIZATION_CODE,
  ...overrides,
});

describe('oAuthResolveApplicationClient', () => {
  it('resolves the single client matching the grant type', async () => {
    const findApplication = buildFind(vi.fn().mockResolvedValue(buildApplication()));

    const client = await oAuthResolveApplicationClient(findApplication, args());

    expect(client.id).toBe(CLIENT_ID);
  });

  it('queries the application by code with clients eager-loaded', async () => {
    const main = vi.fn().mockResolvedValue(buildApplication());
    await oAuthResolveApplicationClient(buildFind(main), args());

    expect(main).toHaveBeenCalledWith({
      where: { code: { eq: APPLICATION_CODE } },
      relations: { clients: true },
    });
  });

  it('throws InvalidClientError when the application is not found (repository throws)', async () => {
    const findApplication = buildFind(vi.fn().mockRejectedValue(new Error('NotFound')));

    await expect(oAuthResolveApplicationClient(findApplication, args())).rejects.toBeInstanceOf(
      InvalidClientError,
    );
  });

  it('throws InvalidClientError when the application secret mismatches', async () => {
    const findApplication = buildFind(
      vi.fn().mockResolvedValue(buildApplication({ secret: 'different' })),
    );

    await expect(oAuthResolveApplicationClient(findApplication, args())).rejects.toBeInstanceOf(
      InvalidClientError,
    );
  });

  it('throws UnauthorizedClientError when no client matches the grant type', async () => {
    const findApplication = buildFind(
      vi
        .fn()
        .mockResolvedValue(
          buildApplication({ clients: [{ id: 'x', grantType: 'REFRESH_TOKEN', isActive: true }] }),
        ),
    );

    await expect(oAuthResolveApplicationClient(findApplication, args())).rejects.toBeInstanceOf(
      UnauthorizedClientError,
    );
  });

  it('throws UnauthorizedClientError when the application has no clients at all', async () => {
    const findApplication = buildFind(vi.fn().mockResolvedValue(buildApplication({ clients: [] })));

    await expect(oAuthResolveApplicationClient(findApplication, args())).rejects.toBeInstanceOf(
      UnauthorizedClientError,
    );
  });

  it('throws InternalServerErrorException and logs when more than one client matches the grant', async () => {
    const errorSpy = vi.spyOn(Logger.prototype, 'error').mockImplementation(() => {});
    const findApplication = buildFind(
      vi.fn().mockResolvedValue(
        buildApplication({
          clients: [
            { id: 'cli-a', grantType: 'AUTHORIZATION_CODE', isActive: true },
            { id: 'cli-b', grantType: 'AUTHORIZATION_CODE', isActive: true },
          ],
        }),
      ),
    );

    await expect(oAuthResolveApplicationClient(findApplication, args())).rejects.toBeInstanceOf(
      InternalServerErrorException,
    );
    expect(errorSpy).toHaveBeenCalledWith(expect.stringContaining('ambiguous configuration'));

    errorSpy.mockRestore();
  });

  it('selects the REFRESH_TOKEN client when that grant is requested', async () => {
    const findApplication = buildFind(
      vi.fn().mockResolvedValue(
        buildApplication({
          clients: [
            { id: 'cli-auth', grantType: 'AUTHORIZATION_CODE', isActive: true },
            { id: 'cli-ref', grantType: 'REFRESH_TOKEN', isActive: true },
          ],
        }),
      ),
    );

    const client = await oAuthResolveApplicationClient(
      findApplication,
      args({ grantType: OAuthClientGrantTypeEnum.REFRESH_TOKEN }),
    );

    expect(client.id).toBe('cli-ref');
  });
});

// ──────────────────────────────────────────────────────────────────────────────
// oAuthResolveApplicationClientWithoutSecret
// RFC 6749 §4.1.1: the Authorization Request is a browser redirect — no secret.
// ──────────────────────────────────────────────────────────────────────────────

describe('oAuthResolveApplicationClientWithoutSecret', () => {
  const AUTH_CODE_CLIENT_ID = 'cli-auth-code-uuid';

  const buildAppWithAuthCodeClient = (overrides: Record<string, unknown> = {}) =>
    buildApplication({
      clients: [{ id: AUTH_CODE_CLIENT_ID, grantType: 'AUTHORIZATION_CODE', isActive: true }],
      ...overrides,
    });

  const argsWithoutSecret = (
    overrides: Partial<Parameters<typeof oAuthResolveApplicationClientWithoutSecret>[1]> = {},
  ) => ({
    clientId: APPLICATION_CODE,
    grantType: OAuthClientGrantTypeEnum.AUTHORIZATION_CODE,
    ...overrides,
  });

  // ── RFC 6749 §4.1.1 REGRESSION GUARD ─────────────────────────────────────
  // Proves the bug: using oAuthResolveApplicationClient (with-secret) at /authorize
  // with a real non-empty secret always returns InvalidClientError because
  // oAuthSafeStringCompare(secret, '') fails for any real secret.
  it('resolves the AUTHORIZATION_CODE client even when the application has a NON-EMPTY secret (RFC 6749 §4.1.1)', async () => {
    const APPLICATION_WITH_REAL_SECRET = 'app-secret-123';
    const findApplication = buildFind(
      vi
        .fn()
        .mockResolvedValue(buildAppWithAuthCodeClient({ secret: APPLICATION_WITH_REAL_SECRET })),
    );

    // This MUST succeed — no secret is required at /authorize.
    const client = await oAuthResolveApplicationClientWithoutSecret(
      findApplication,
      argsWithoutSecret(),
    );

    expect(client.id).toBe(AUTH_CODE_CLIENT_ID);
  });

  it('resolves the client matching AUTHORIZATION_CODE grant', async () => {
    const findApplication = buildFind(vi.fn().mockResolvedValue(buildAppWithAuthCodeClient()));

    const client = await oAuthResolveApplicationClientWithoutSecret(
      findApplication,
      argsWithoutSecret(),
    );

    expect(client.id).toBe(AUTH_CODE_CLIENT_ID);
  });

  it('queries the application by code with clients eager-loaded (no secret sent)', async () => {
    const main = vi.fn().mockResolvedValue(buildAppWithAuthCodeClient());
    await oAuthResolveApplicationClientWithoutSecret(buildFind(main), argsWithoutSecret());

    expect(main).toHaveBeenCalledWith({
      where: { code: { eq: APPLICATION_CODE } },
      relations: { clients: true },
    });
  });

  it('propagates unexpected repository errors as-is (does NOT convert to InvalidClientError)', async () => {
    // Per Fix 3: only "not found" (null return) becomes InvalidClientError.
    // Transient DB faults (throws) propagate → 500, not invalid_client.
    const dbError = new Error('DB connection refused');
    const findApplication = buildFind(vi.fn().mockRejectedValue(dbError));

    await expect(
      oAuthResolveApplicationClientWithoutSecret(findApplication, argsWithoutSecret()),
    ).rejects.toBe(dbError);
  });

  // ── HTTP STATUS REGRESSION GUARD (spec §4.1 — authorize path) ───────────────
  // RFC 6749 §4.1.2.1 + spec requirement: an unknown client_id at /authorize
  // MUST be rejected with HTTP 400 WITHOUT redirecting. InvalidClientError (401)
  // is CORRECT for the /token endpoint (client authentication failure) but WRONG
  // here — the /authorize endpoint does not authenticate the client, it only
  // identifies it. An unknown client_id is a bad-request, not an auth failure.
  it('throws a 400-class error (NOT 401) when the application query returns null — spec §4.1 regression guard', async () => {
    const findApplication = buildFind(vi.fn().mockResolvedValue(null));

    const rejection = oAuthResolveApplicationClientWithoutSecret(
      findApplication,
      argsWithoutSecret(),
    );

    // Assert the concrete error type (InvalidRequestError extends BadRequestException → 400).
    await expect(rejection).rejects.toBeInstanceOf(InvalidRequestError);
    // Belt-and-suspenders: verify it is a BadRequestException (HTTP 400), NOT UnauthorizedException (401).
    await expect(rejection).rejects.toBeInstanceOf(BadRequestException);
  });

  it('throws UnauthorizedClientError when no client has AUTHORIZATION_CODE grant', async () => {
    const findApplication = buildFind(
      vi
        .fn()
        .mockResolvedValue(
          buildApplication({
            clients: [{ id: 'cli-x', grantType: 'REFRESH_TOKEN', isActive: true }],
          }),
        ),
    );

    await expect(
      oAuthResolveApplicationClientWithoutSecret(findApplication, argsWithoutSecret()),
    ).rejects.toBeInstanceOf(UnauthorizedClientError);
  });

  it('throws InternalServerErrorException when multiple AUTHORIZATION_CODE clients exist', async () => {
    const errorSpy = vi.spyOn(Logger.prototype, 'error').mockImplementation(() => {});
    const findApplication = buildFind(
      vi.fn().mockResolvedValue(
        buildApplication({
          clients: [
            { id: 'cli-a', grantType: 'AUTHORIZATION_CODE', isActive: true },
            { id: 'cli-b', grantType: 'AUTHORIZATION_CODE', isActive: true },
          ],
        }),
      ),
    );

    await expect(
      oAuthResolveApplicationClientWithoutSecret(findApplication, argsWithoutSecret()),
    ).rejects.toBeInstanceOf(InternalServerErrorException);
    expect(errorSpy).toHaveBeenCalledWith(expect.stringContaining('ambiguous configuration'));

    errorSpy.mockRestore();
  });
});

describe('oAuthSelectApplicationClient', () => {
  it('returns the single client matching the grant type', () => {
    const clients = [
      { id: 'cli-a', grantType: 'AUTHORIZATION_CODE', isActive: true },
      { id: 'cli-b', grantType: 'CLIENT_CREDENTIALS', isActive: true },
    ] as never;

    const client = oAuthSelectApplicationClient(
      clients,
      APPLICATION_CODE,
      OAuthClientGrantTypeEnum.CLIENT_CREDENTIALS,
    );

    expect(client.id).toBe('cli-b');
  });

  it('throws UnauthorizedClientError when no client matches', () => {
    const clients = [{ id: 'cli-a', grantType: 'AUTHORIZATION_CODE', isActive: true }] as never;

    expect(() =>
      oAuthSelectApplicationClient(
        clients,
        APPLICATION_CODE,
        OAuthClientGrantTypeEnum.CLIENT_CREDENTIALS,
      ),
    ).toThrow(UnauthorizedClientError);
  });

  it('throws InternalServerErrorException when two clients match', () => {
    const errorSpy = vi.spyOn(Logger.prototype, 'error').mockImplementation(() => {});
    const clients = [
      { id: 'cli-a', grantType: 'CLIENT_CREDENTIALS', isActive: true },
      { id: 'cli-b', grantType: 'CLIENT_CREDENTIALS', isActive: true },
    ] as never;

    expect(() =>
      oAuthSelectApplicationClient(
        clients,
        APPLICATION_CODE,
        OAuthClientGrantTypeEnum.CLIENT_CREDENTIALS,
      ),
    ).toThrow(InternalServerErrorException);
    expect(errorSpy).toHaveBeenCalledWith(expect.stringContaining('ambiguous configuration'));
  });

  it('treats an inactive client as nonexistent: only inactive candidates -> UnauthorizedClientError', () => {
    const clients = [{ id: 'cli-a', grantType: 'CLIENT_CREDENTIALS', isActive: false }] as never;

    expect(() =>
      oAuthSelectApplicationClient(
        clients,
        APPLICATION_CODE,
        OAuthClientGrantTypeEnum.CLIENT_CREDENTIALS,
      ),
    ).toThrow(UnauthorizedClientError);
  });

  it('discards an inactive client before counting: one active plus one inactive selects the active one', () => {
    const errorSpy = vi.spyOn(Logger.prototype, 'error').mockImplementation(() => {});
    const clients = [
      { id: 'cli-old', grantType: 'CLIENT_CREDENTIALS', isActive: false },
      { id: 'cli-live', grantType: 'CLIENT_CREDENTIALS', isActive: true },
    ] as never;

    const client = oAuthSelectApplicationClient(
      clients,
      APPLICATION_CODE,
      OAuthClientGrantTypeEnum.CLIENT_CREDENTIALS,
    );

    expect(client.id).toBe('cli-live');
    expect(errorSpy).not.toHaveBeenCalled();
  });

  it('still fails with a 500 for two ACTIVE clients of the same grant', () => {
    vi.spyOn(Logger.prototype, 'error').mockImplementation(() => {});
    const clients = [
      { id: 'cli-a', grantType: 'AUTHORIZATION_CODE', isActive: true },
      { id: 'cli-b', grantType: 'AUTHORIZATION_CODE', isActive: true },
      { id: 'cli-c', grantType: 'AUTHORIZATION_CODE', isActive: false },
    ] as never;

    expect(() =>
      oAuthSelectApplicationClient(
        clients,
        APPLICATION_CODE,
        OAuthClientGrantTypeEnum.AUTHORIZATION_CODE,
      ),
    ).toThrow(InternalServerErrorException);
  });
});
