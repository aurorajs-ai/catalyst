/**
 * Unit tests for OAuthCentralApplicationInitializer: in `local-provider` mode every boot demands
 * `OAUTH_APPLICATION_CODE` and `OAUTH_APPLICATION_SECRET`, and completes a confidential `aurora` that has no secret, whether or
 * not the bootstrap seeder runs.
 */
import { OAuthApplicationTokenEndpointAuthMethodEnum } from '@api/graphql.js';
import {
  OAuthFindApplicationByIdService,
  OAuthFindApplicationService,
  OAuthUpdateApplicationByIdHandler,
  OAuthUpdateApplicationByIdService,
} from '@app/o-auth/application/index.js';
import { DRIZZLE_CONNECTION } from '@aurorajs.dev/core-back';
import { ConfigService } from '@nestjs/config';
import { EventEmitter2 } from '@nestjs/event-emitter';
import { Test } from '@nestjs/testing';
import * as bcrypt from 'bcrypt';
import { PgDialect } from 'drizzle-orm/pg-core';
import type { Mock } from 'vitest';

import { OAuthCentralApplicationInitializer } from './o-auth-central-application.initializer.js';

const SECRET = 'central-application-secret';
const APPLICATION_ID = '8bb03dc8-c97b-4e06-b1b0-3c62e108fd80';

const confidential = (secret: string | null) => ({
  id: APPLICATION_ID,
  code: 'aurora',
  name: 'Aurora',
  tokenEndpointAuthMethod: OAuthApplicationTokenEndpointAuthMethodEnum.CLIENT_SECRET_BASIC,
  secret,
});

describe('OAuthCentralApplicationInitializer', () => {
  let env: Record<string, string | undefined>;
  let findApplication: { main: Mock };
  let updateService: { main: Mock };
  let db: { transaction: Mock };
  let tx: { execute: Mock };

  const boot = async (): Promise<void> => {
    const module = await Test.createTestingModule({
      providers: [
        OAuthCentralApplicationInitializer,
        OAuthUpdateApplicationByIdHandler,
        { provide: ConfigService, useValue: { get: (key: string) => env[key] } },
        { provide: DRIZZLE_CONNECTION, useValue: db },
        { provide: OAuthFindApplicationService, useValue: findApplication },
        { provide: OAuthUpdateApplicationByIdService, useValue: updateService },
        {
          provide: OAuthFindApplicationByIdService,
          useValue: { main: vi.fn(() => findApplication.main()) },
        },
        { provide: EventEmitter2, useValue: { emit: vi.fn() } },
      ],
    }).compile();

    await module.get(OAuthCentralApplicationInitializer).onApplicationBootstrap();
  };

  beforeEach(() => {
    env = {
      OAUTH_STRATEGY: 'local-provider',
      OAUTH_APPLICATION_CODE: 'aurora',
      OAUTH_APPLICATION_SECRET: SECRET,
    };
    findApplication = { main: vi.fn().mockResolvedValue(confidential(null)) };
    updateService = { main: vi.fn().mockResolvedValue(undefined) };
    tx = { execute: vi.fn().mockResolvedValue(undefined) };
    db = { transaction: vi.fn(async (callback: (t: unknown) => Promise<void>) => callback(tx)) };
  });

  it.each([
    ['OAUTH_APPLICATION_CODE', undefined],
    ['OAUTH_APPLICATION_CODE', ''],
    ['OAUTH_APPLICATION_SECRET', undefined],
    ['OAUTH_APPLICATION_SECRET', ''],
  ])('stops the boot and names the variable when %s is %j', async (variable, value) => {
    env[variable] = value;
    // The check does not depend on the bootstrap seeder.
    vi.stubEnv('NODE_ENV', 'production');

    await expect(boot()).rejects.toThrow(`${variable} is required`);
    expect(updateService.main).not.toHaveBeenCalled();
    vi.unstubAllEnvs();
  });

  it.each([undefined, 'none', 'aurora-hub'])(
    'does nothing and demands no variable when OAUTH_STRATEGY is %j',
    async (strategy) => {
      env = { OAUTH_STRATEGY: strategy };

      await expect(boot()).resolves.toBeUndefined();
      expect(db.transaction).not.toHaveBeenCalled();
      expect(updateService.main).not.toHaveBeenCalled();
    },
  );

  it('stores the bcrypt hash in a confidential aurora that has no secret', async () => {
    await boot();

    expect(updateService.main).toHaveBeenCalledTimes(1);
    const [stored] = updateService.main.mock.calls[0];
    expect(stored.id).toBe(APPLICATION_ID);
    expect(bcrypt.compareSync(SECRET, stored.secret)).toBe(true);
  });

  it('never replaces a stored secret, also when it differs from the environment', async () => {
    findApplication.main.mockResolvedValue(confidential(bcrypt.hashSync('operator-secret', 4)));

    await boot();

    expect(updateService.main).not.toHaveBeenCalled();
  });

  it('writes nothing to a public aurora', async () => {
    findApplication.main.mockResolvedValue({
      ...confidential(null),
      tokenEndpointAuthMethod: OAuthApplicationTokenEndpointAuthMethodEnum.NONE,
    });

    await boot();

    expect(updateService.main).not.toHaveBeenCalled();
  });

  it('writes nothing when there is no aurora', async () => {
    findApplication.main.mockResolvedValue(null);

    await expect(boot()).resolves.toBeUndefined();
    expect(updateService.main).not.toHaveBeenCalled();
  });

  it('takes an advisory lock and then reads and writes inside that transaction', async () => {
    await boot();

    const statement = new PgDialect().sqlToQuery(tx.execute.mock.calls[0][0]);
    expect(statement.sql).toContain('pg_advisory_xact_lock');
    expect(tx.execute.mock.invocationCallOrder[0]).toBeLessThan(
      findApplication.main.mock.invocationCallOrder[0],
    );
    const inTransaction = expect.objectContaining({ repositoryOptions: { transaction: tx } });
    expect(findApplication.main).toHaveBeenCalledWith(
      { where: { code: { eq: 'aurora' } } },
      {},
      inTransaction,
    );
    expect(updateService.main).toHaveBeenCalledWith(expect.anything(), undefined, inTransaction);
  });
});
