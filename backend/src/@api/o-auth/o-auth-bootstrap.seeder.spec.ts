/**
 * Unit tests for OAuthBootstrapSeeder.
 *
 * The seeder acts only on an EMPTY `o_auth_application` table (the convention of every seeder):
 * on an initialized system it neither creates nor reconciles anything. On an empty one it seeds
 * `aurora` as a CONFIDENTIAL client (`CLIENT_SECRET_BASIC`, the hash of
 * `OAUTH_APPLICATION_SECRET`) with the AUTHORIZATION_CODE client the SPA logs in through.
 */

import * as bcrypt from 'bcrypt';
import type { Mock } from 'vitest';

import {
  OAuthApplicationTokenEndpointAuthMethodEnum,
  OAuthClientGrantTypeEnum,
} from '@api/graphql.js';
import { OAuthCreateApplicationClientService } from '@app/o-auth/application-client/index.js';
import {
  OAuthCreateApplicationHandler,
  OAuthCreateApplicationService,
  OAuthFindApplicationByIdService,
  OAuthFindApplicationService,
} from '@app/o-auth/application/index.js';
import { OAuthCreateClientHandler } from '@app/o-auth/client/index.js';
import { DRIZZLE_CONNECTION } from '@aurorajs.dev/core-back';
import { EventEmitter2 } from '@nestjs/event-emitter';
import { Test, TestingModule } from '@nestjs/testing';

import {
  BOOTSTRAP_OAUTH_APP_CODE,
  BOOTSTRAP_OAUTH_APP_ID,
  BOOTSTRAP_OAUTH_CLIENT_ID,
  OAuthBootstrapSeeder,
} from './o-auth-bootstrap.seeder.js';

describe('OAuthBootstrapSeeder', () => {
  let seeder: OAuthBootstrapSeeder;
  let findApp: { main: Mock };
  let createApp: { main: Mock };
  let createClient: { main: Mock };
  let createAppClient: { main: Mock };
  let db: { transaction: Mock };
  const tx = { marker: 'FAKE_TX_HANDLE' };
  const SECRET = 'central-application-secret';

  beforeEach(async () => {
    vi.clearAllMocks();
    process.env.NODE_ENV = 'test';
    delete process.env.BOOTSTRAP_SEED;
    delete process.env.OAUTH_SIGN_IN_FRONTEND_URL;
    process.env.OAUTH_APPLICATION_SECRET = SECRET;

    findApp = { main: vi.fn().mockResolvedValue(null) };
    createApp = { main: vi.fn().mockResolvedValue(undefined) };
    createClient = { main: vi.fn().mockResolvedValue(undefined) };
    createAppClient = { main: vi.fn().mockResolvedValue(undefined) };
    db = { transaction: vi.fn(async (callback: (t: unknown) => Promise<void>) => callback(tx)) };

    const module: TestingModule = await Test.createTestingModule({
      providers: [
        OAuthBootstrapSeeder,
        { provide: DRIZZLE_CONNECTION, useValue: db },
        { provide: OAuthFindApplicationService, useValue: findApp },
        { provide: OAuthCreateApplicationHandler, useValue: createApp },
        { provide: OAuthCreateClientHandler, useValue: createClient },
        { provide: OAuthCreateApplicationClientService, useValue: createAppClient },
      ],
    }).compile();

    seeder = module.get(OAuthBootstrapSeeder);
  });

  afterAll(() => {
    delete process.env.OAUTH_APPLICATION_SECRET;
    delete process.env.BOOTSTRAP_SEED;
    delete process.env.OAUTH_SIGN_IN_FRONTEND_URL;
  });

  it('does nothing when NODE_ENV=production and BOOTSTRAP_SEED is not set', async () => {
    process.env.NODE_ENV = 'production';

    await seeder.onApplicationBootstrap();

    expect(findApp.main).not.toHaveBeenCalled();
    expect(createApp.main).not.toHaveBeenCalled();
  });

  describe('non-empty o_auth_application', () => {
    beforeEach(() => {
      findApp.main.mockResolvedValue({ id: 'any-existing-application' });
    });

    it('writes nothing, whatever secret the environment holds now', async () => {
      process.env.OAUTH_APPLICATION_SECRET = 'a-different-secret';

      await seeder.onApplicationBootstrap();

      expect(createApp.main).not.toHaveBeenCalled();
      expect(createClient.main).not.toHaveBeenCalled();
      expect(createAppClient.main).not.toHaveBeenCalled();
    });
  });

  describe('empty o_auth_application', () => {
    it('detects emptiness by reading any application, with no filter', async () => {
      await seeder.onApplicationBootstrap();

      expect(findApp.main).toHaveBeenCalledWith();
    });

    it('seeds aurora as a confidential application with the secret of the environment', async () => {
      await seeder.onApplicationBootstrap();

      expect(createApp.main).toHaveBeenCalledTimes(1);
      const [payload] = createApp.main.mock.calls[0];
      expect(payload).toMatchObject({
        id: BOOTSTRAP_OAUTH_APP_ID,
        code: BOOTSTRAP_OAUTH_APP_CODE,
        tokenEndpointAuthMethod: OAuthApplicationTokenEndpointAuthMethodEnum.CLIENT_SECRET_BASIC,
        secret: SECRET,
      });
      expect(payload).not.toHaveProperty('isMaster');
    });

    it.each([undefined, ''])(
      'seeds nothing when OAUTH_APPLICATION_SECRET is %j',
      async (secret) => {
        if (secret === undefined) delete process.env.OAUTH_APPLICATION_SECRET;
        else process.env.OAUTH_APPLICATION_SECRET = secret;

        await seeder.onApplicationBootstrap();

        expect(db.transaction).not.toHaveBeenCalled();
        expect(createApp.main).not.toHaveBeenCalled();
      },
    );

    it('seeds the AUTHORIZATION_CODE client the IAM bootstrap admin points at', async () => {
      await seeder.onApplicationBootstrap();

      expect(BOOTSTRAP_OAUTH_CLIENT_ID).toBe('a0000000-0000-4000-8000-000000000011');
      expect(createClient.main).toHaveBeenCalledTimes(1);
      expect(createClient.main).toHaveBeenCalledWith(
        expect.objectContaining({
          id: BOOTSTRAP_OAUTH_CLIENT_ID,
          grantType: OAuthClientGrantTypeEnum.AUTHORIZATION_CODE,
          isActive: true,
        }),
        expect.anything(),
      );
    });

    it('registers the SPA callback on the default frontend URL', async () => {
      await seeder.onApplicationBootstrap();

      expect(createClient.main).toHaveBeenCalledWith(
        expect.objectContaining({ redirect: 'http://localhost:4200/auth/callback' }),
        expect.anything(),
      );
    });

    it('registers the SPA callback on OAUTH_SIGN_IN_FRONTEND_URL when it is set', async () => {
      process.env.OAUTH_SIGN_IN_FRONTEND_URL = 'https://panel.example.com';

      await seeder.onApplicationBootstrap();

      expect(createClient.main).toHaveBeenCalledWith(
        expect.objectContaining({ redirect: 'https://panel.example.com/auth/callback' }),
        expect.anything(),
      );
    });

    it('links the application and the client with the pivot', async () => {
      await seeder.onApplicationBootstrap();

      expect(createAppClient.main).toHaveBeenCalledTimes(1);
      expect(createAppClient.main).toHaveBeenCalledWith(
        {
          applicationId: BOOTSTRAP_OAUTH_APP_ID,
          clientId: BOOTSTRAP_OAUTH_CLIENT_ID,
        },
        expect.anything(),
      );
    });

    it('writes the application, the client and the pivot inside ONE transaction', async () => {
      await seeder.onApplicationBootstrap();

      expect(db.transaction).toHaveBeenCalledTimes(1);
      const expectedMeta = expect.objectContaining({
        repositoryOptions: { transaction: tx },
      });
      expect(createApp.main).toHaveBeenCalledWith(expect.anything(), expectedMeta);
      expect(createClient.main).toHaveBeenCalledWith(expect.anything(), expectedMeta);
      expect(createAppClient.main).toHaveBeenCalledWith(expect.anything(), expectedMeta);
    });

    it('opens no transaction when the table is not empty', async () => {
      findApp.main.mockResolvedValue({ id: 'any-existing-application' });

      await seeder.onApplicationBootstrap();

      expect(db.transaction).not.toHaveBeenCalled();
    });

    it('lets the transaction roll back when the client write fails: the failure propagates through it', async () => {
      createClient.main.mockRejectedValue(new Error('client write failed'));
      let transactionRejected = false;
      db.transaction.mockImplementation(async (callback: (t: unknown) => Promise<void>) => {
        try {
          await callback(tx);
        } catch (err) {
          transactionRejected = true;
          throw err;
        }
      });

      await seeder.onApplicationBootstrap();

      expect(transactionRejected).toBe(true);
      expect(createAppClient.main).not.toHaveBeenCalled();
    });

    it('swallows a seeding failure so the application still boots', async () => {
      createApp.main.mockRejectedValue(new Error('db down'));

      await expect(seeder.onApplicationBootstrap()).resolves.toBeUndefined();
    });
  });

  describe('with the real create handler', () => {
    it('stores the bcrypt hash of the secret, hashed exactly once', async () => {
      const createService = { main: vi.fn().mockResolvedValue(undefined) };
      const module = await Test.createTestingModule({
        providers: [
          OAuthBootstrapSeeder,
          OAuthCreateApplicationHandler,
          { provide: EventEmitter2, useValue: { emit: vi.fn() } },
          { provide: OAuthCreateApplicationService, useValue: createService },
          { provide: OAuthFindApplicationByIdService, useValue: { main: vi.fn() } },
          { provide: DRIZZLE_CONNECTION, useValue: db },
          { provide: OAuthFindApplicationService, useValue: findApp },
          { provide: OAuthCreateClientHandler, useValue: createClient },
          { provide: OAuthCreateApplicationClientService, useValue: createAppClient },
        ],
      }).compile();

      await module.get(OAuthBootstrapSeeder).onApplicationBootstrap();

      const [stored] = createService.main.mock.calls[0];
      expect(stored.secret).toMatch(/^\$2[aby]\$10\$/);
      expect(bcrypt.compareSync(SECRET, stored.secret)).toBe(true);
    });
  });
});
