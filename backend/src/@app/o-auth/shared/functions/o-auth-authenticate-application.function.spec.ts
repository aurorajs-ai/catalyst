/**
 * Unit tests for oAuthAuthenticateApplication after the bcrypt.compare migration (D2).
 *
 * We mock 'bcrypt' at the module level because the bcrypt native addon marks its
 * exports as non-configurable in some environments, making vi.spyOn unreliable.
 * The mock is replaced per-test via bcryptCompareMock.mockResolvedValue(…).
 */
vi.mock('bcrypt', () => ({
  compare: vi.fn(),
}));

import type { Mock } from 'vitest';
import * as bcrypt from 'bcrypt';
import { InvalidClientError } from '../../flows/domain/errors/index.js';
import {
  oAuthAuthenticateApplication,
  type OAuthFindApplicationPort,
} from './o-auth-authenticate-application.function.js';

// Typed reference to the mocked compare function
const bcryptCompareMock = bcrypt.compare as Mock;

const APPLICATION_CODE = 'aurora';
// The plaintext the frontend presents on the password grant
const APPLICATION_SECRET_PLAINTEXT = 'aurora-dev-secret';
// A bcrypt hash of the plaintext (stored in the DB)
const APPLICATION_SECRET_HASH = '$2b$10$someHashOfAuroraDevSecret.xxxxx';

const buildApplication = (overrides: Record<string, unknown> = {}) => ({
  id: 'app-1111-1111-1111-111111111111',
  code: APPLICATION_CODE,
  secret: APPLICATION_SECRET_HASH,
  clients: [{ id: 'cli-1111', grantType: 'PASSWORD' }],
  ...overrides,
});

const buildFind = (impl: Mock): OAuthFindApplicationPort => ({ main: impl });

const args = (overrides: Partial<Parameters<typeof oAuthAuthenticateApplication>[1]> = {}) => ({
  clientId: APPLICATION_CODE,
  clientSecret: APPLICATION_SECRET_PLAINTEXT,
  ...overrides,
});

describe('oAuthAuthenticateApplication — bcrypt.compare verification', () => {
  beforeEach(() => {
    vi.clearAllMocks();
  });

  it('(a) returns the application when presented plaintext matches the stored bcrypt hash', async () => {
    const application = buildApplication();
    const findApplication = buildFind(vi.fn().mockResolvedValue(application));
    bcryptCompareMock.mockResolvedValue(true);

    const result = await oAuthAuthenticateApplication(findApplication, args());

    expect(result).toBe(application);
    expect(bcryptCompareMock).toHaveBeenCalledWith(
      APPLICATION_SECRET_PLAINTEXT,
      APPLICATION_SECRET_HASH,
    );
  });

  it('(b) throws InvalidClientError when bcrypt.compare returns false (wrong plaintext)', async () => {
    const application = buildApplication();
    const findApplication = buildFind(vi.fn().mockResolvedValue(application));
    bcryptCompareMock.mockResolvedValue(false);

    await expect(
      oAuthAuthenticateApplication(findApplication, args({ clientSecret: 'wrong-plaintext' })),
    ).rejects.toBeInstanceOf(InvalidClientError);
  });

  it('(c) throws InvalidClientError for unknown code — indistinguishable from wrong secret', async () => {
    // Repository throws (application not found)
    const findApplication = buildFind(vi.fn().mockRejectedValue(new Error('NotFound')));
    bcryptCompareMock.mockResolvedValue(false);

    await expect(
      oAuthAuthenticateApplication(findApplication, args({ clientId: 'unknown-code' })),
    ).rejects.toBeInstanceOf(InvalidClientError);

    // The dummy comparison MUST have run — no early short-circuit on the not-found path
    expect(bcryptCompareMock).toHaveBeenCalledTimes(1);
  });

  it('(d) the not-found path (null return) performs a bcrypt comparison (timing-equivalent to a real compare)', async () => {
    // Repository returns null (application not found)
    const findApplication = buildFind(vi.fn().mockResolvedValue(null));
    bcryptCompareMock.mockResolvedValue(false);

    await expect(oAuthAuthenticateApplication(findApplication, args())).rejects.toBeInstanceOf(
      InvalidClientError,
    );

    // Dummy bcrypt.compare must run even when the application was not found
    expect(bcryptCompareMock).toHaveBeenCalledTimes(1);
  });

  it('queries the application by code with clients eager-loaded', async () => {
    const main = vi.fn().mockResolvedValue(buildApplication());
    bcryptCompareMock.mockResolvedValue(true);

    await oAuthAuthenticateApplication(buildFind(main), args());

    expect(main).toHaveBeenCalledWith({
      where: { code: { eq: APPLICATION_CODE } },
      relations: { clients: true },
    });
  });
});
