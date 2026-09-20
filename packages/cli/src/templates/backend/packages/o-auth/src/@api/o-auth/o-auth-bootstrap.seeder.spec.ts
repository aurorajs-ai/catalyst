/**
 * Smoke tests for OAuthBootstrapSeeder.
 *
 * After the bcrypt migration (add-oauth-application-secret-hashing):
 * - The seeder now injects OAuthUpdateApplicationByIdHandler (has @ApplySchema → hashes),
 *   NOT OAuthUpdateApplicationByIdService (no hashing).
 * - The drift check uses bcrypt.compare(plaintext, existing.secret) instead of !==.
 * - BOOTSTRAP_OAUTH_APP_SECRET is the PLAINTEXT the frontend sends.
 *
 * Key TDD behaviours verified:
 *   (a) Fresh boot: creates application via handler with the PLAINTEXT secret.
 *   (b) Second boot (healthy): bcrypt.compare(plaintext, stored) → true → NO update written.
 *   (c) Drifted/legacy secret: bcrypt.compare returns false → EXACTLY ONE update through the HANDLER.
 */

vi.mock('bcrypt', () => ({
  compare: vi.fn(),
  compareSync: vi.fn(),
}));

import type { Mock } from 'vitest';
import { EventEmitter2 } from '@nestjs/event-emitter';
import { Test, TestingModule } from '@nestjs/testing';
import * as bcrypt from 'bcrypt';

import {
  OAuthCreateApplicationHandler,
  OAuthFindApplicationService,
  OAuthUpdateApplicationByIdHandler,
} from '@app/o-auth/application/index.js';
import {
  OAuthCreateApplicationClientService,
  OAuthFindApplicationClientByIdService,
} from '@app/o-auth/application-client/index.js';
import { OAuthCreateClientHandler, OAuthFindClientService } from '@app/o-auth/client/index.js';

import {
  BOOTSTRAP_OAUTH_APP_CODE,
  BOOTSTRAP_OAUTH_APP_ID,
  BOOTSTRAP_OAUTH_APP_SECRET,
  BOOTSTRAP_OAUTH_CLIENT_ID,
  OAuthBootstrapSeeder,
} from './o-auth-bootstrap.seeder.js';

const bcryptCompareMock = bcrypt.compare as Mock;

describe('OAuthBootstrapSeeder', () => {
  let seeder: OAuthBootstrapSeeder;

  const findApp = { main: vi.fn() };
  const createApp = { main: vi.fn() };
  const updateAppHandler = { main: vi.fn() };
  const findClient = { main: vi.fn() };
  const createClient = { main: vi.fn() };
  const findAppClient = { main: vi.fn() };
  const createAppClient = { main: vi.fn() };
  const eventEmitter = { emit: vi.fn() };

  beforeAll(async () => {
    const module: TestingModule = await Test.createTestingModule({
      providers: [
        OAuthBootstrapSeeder,
        { provide: OAuthFindApplicationService, useValue: findApp },
        { provide: OAuthCreateApplicationHandler, useValue: createApp },
        // Uses the UPDATE HANDLER (carries @ApplySchema → hashes), NOT the service
        { provide: OAuthUpdateApplicationByIdHandler, useValue: updateAppHandler },
        { provide: OAuthFindClientService, useValue: findClient },
        { provide: OAuthCreateClientHandler, useValue: createClient },
        { provide: OAuthFindApplicationClientByIdService, useValue: findAppClient },
        { provide: OAuthCreateApplicationClientService, useValue: createAppClient },
        { provide: EventEmitter2, useValue: eventEmitter },
      ],
    }).compile();

    seeder = module.get<OAuthBootstrapSeeder>(OAuthBootstrapSeeder);
  });

  beforeEach(() => {
    vi.clearAllMocks();
    process.env.NODE_ENV = 'test';
    delete process.env.BOOTSTRAP_SEED;
  });

  afterAll(() => {
    delete process.env.BOOTSTRAP_SEED;
  });

  it('does nothing when NODE_ENV=production and BOOTSTRAP_SEED is not set', async () => {
    process.env.NODE_ENV = 'production';

    await seeder.onApplicationBootstrap();

    expect(findApp.main).not.toHaveBeenCalled();
    expect(createApp.main).not.toHaveBeenCalled();
  });

  it('queries existence with Aurora Query DSL operator objects, not bare Sequelize-style equality', async () => {
    // F3 cutover: DrizzleCriteria's default-deny whitelist validator rejects a bare
    // `{ code: 'x' }` leaf — every comparison must be an operator object, e.g.
    // `{ code: { eq: 'x' } }`. A mocked service hides this at the unit-test boundary
    // unless the exact `where` shape is pinned here.
    findApp.main.mockResolvedValue(null);
    findClient.main.mockResolvedValue(null);
    findAppClient.main.mockResolvedValue(null);
    createApp.main.mockResolvedValue(undefined);
    createClient.main.mockResolvedValue(undefined);
    createAppClient.main.mockResolvedValue(undefined);

    await seeder.onApplicationBootstrap();

    expect(findApp.main).toHaveBeenCalledWith({
      where: { code: { eq: BOOTSTRAP_OAUTH_APP_CODE } },
    });
    expect(findClient.main).toHaveBeenCalledWith({
      where: { id: { eq: BOOTSTRAP_OAUTH_CLIENT_ID } },
    });
  });

  it('(a) creates application via handler with the PLAINTEXT secret on a fresh boot', async () => {
    findApp.main.mockResolvedValue(null);
    findClient.main.mockResolvedValue(null);
    findAppClient.main.mockResolvedValue(null);
    createApp.main.mockResolvedValue(undefined);
    createClient.main.mockResolvedValue(undefined);
    createAppClient.main.mockResolvedValue(undefined);

    await seeder.onApplicationBootstrap();

    expect(createApp.main).toHaveBeenCalledTimes(1);
    // Must pass the PLAINTEXT; the handler's @ApplySchema will hash it
    expect(createApp.main).toHaveBeenCalledWith(
      expect.objectContaining({ secret: BOOTSTRAP_OAUTH_APP_SECRET }),
    );
    expect(createClient.main).toHaveBeenCalledTimes(1);
    expect(createAppClient.main).toHaveBeenCalledTimes(1);
  });

  it('(b) second boot: bcrypt.compare(plaintext, stored) true → NO update written (no double-hash)', async () => {
    const storedHash = '$2b$10$existinghash';
    findApp.main.mockResolvedValue({
      id: BOOTSTRAP_OAUTH_APP_ID,
      code: BOOTSTRAP_OAUTH_APP_CODE,
      secret: storedHash,
    });
    findClient.main.mockResolvedValue({ id: BOOTSTRAP_OAUTH_CLIENT_ID });
    findAppClient.main.mockResolvedValue({
      applicationId: BOOTSTRAP_OAUTH_APP_ID,
      clientId: BOOTSTRAP_OAUTH_CLIENT_ID,
    });
    // Stored hash already corresponds to the configured plaintext
    bcryptCompareMock.mockResolvedValue(true);

    await seeder.onApplicationBootstrap();

    expect(createApp.main).not.toHaveBeenCalled();
    expect(updateAppHandler.main).not.toHaveBeenCalled();
    // bcrypt.compare was called to check idempotency
    expect(bcryptCompareMock).toHaveBeenCalledWith(BOOTSTRAP_OAUTH_APP_SECRET, storedHash);
  });

  it('(c) drifted/legacy secret: bcrypt.compare false → exactly ONE update through the UPDATE HANDLER', async () => {
    const legacyHash = '$2y$10$EOA/SKEwKRgHPw64kO4LZ.6oy5b8kl6JzW/mCROMfSq6S38/IiywG'; // legacy value
    findApp.main.mockResolvedValue({
      id: BOOTSTRAP_OAUTH_APP_ID,
      code: BOOTSTRAP_OAUTH_APP_CODE,
      secret: legacyHash,
    });
    findClient.main.mockResolvedValue({ id: BOOTSTRAP_OAUTH_CLIENT_ID });
    findAppClient.main.mockResolvedValue({
      applicationId: BOOTSTRAP_OAUTH_APP_ID,
      clientId: BOOTSTRAP_OAUTH_CLIENT_ID,
    });
    // Stored value does not correspond to the configured plaintext
    bcryptCompareMock.mockResolvedValue(false);
    updateAppHandler.main.mockResolvedValue(undefined);

    await seeder.onApplicationBootstrap();

    expect(createApp.main).not.toHaveBeenCalled();
    // Must update through the HANDLER (not the service), so @ApplySchema hashes the plaintext
    expect(updateAppHandler.main).toHaveBeenCalledTimes(1);
    expect(updateAppHandler.main).toHaveBeenCalledWith(
      expect.objectContaining({ id: BOOTSTRAP_OAUTH_APP_ID, secret: BOOTSTRAP_OAUTH_APP_SECRET }),
    );
  });

  it('dispatches NO create calls when all OAuth entities already exist (2nd-boot idempotency)', async () => {
    const storedHash = '$2b$10$existinghash';
    findApp.main.mockResolvedValue({
      id: BOOTSTRAP_OAUTH_APP_ID,
      code: BOOTSTRAP_OAUTH_APP_CODE,
      secret: storedHash,
    });
    findClient.main.mockResolvedValue({ id: BOOTSTRAP_OAUTH_CLIENT_ID });
    findAppClient.main.mockResolvedValue({
      applicationId: BOOTSTRAP_OAUTH_APP_ID,
      clientId: BOOTSTRAP_OAUTH_CLIENT_ID,
    });
    bcryptCompareMock.mockResolvedValue(true);

    await seeder.onApplicationBootstrap();

    expect(createApp.main).not.toHaveBeenCalled();
    expect(updateAppHandler.main).not.toHaveBeenCalled();
    expect(createClient.main).not.toHaveBeenCalled();
    expect(createAppClient.main).not.toHaveBeenCalled();
  });
});
