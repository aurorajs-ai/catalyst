// TDD — RED phase for HubCreateAppHandler (transactional provisioning)
//
// Tests the hand-written transaction + provisioning logic added to the generated
// handler (design D3, task 5).
//
// Design constraints respected:
//   - Testing the HANDLER directly (not the @Auth-decorated resolver/controller).
//     The Auth module drags ESM into ts-jest; see Jest+@Auth ESM limitation in project memory.
//   - @EmitEvent and @ApplySchema fire inside TestingModule; provide EventEmitter2 mock.
//   - Sequelize.transaction is mocked to run the callback synchronously and capture
//     commit/rollback behaviour.
//   - The provisioner port is injected via OAUTH_APPLICATION_PROVISIONER Symbol token.
//   - HubCreateAppService.main + HubFindAppByIdService.main are object-literal mocks.
//
// ESM cascade: @app/hub/app → @app/hub/app/domain → hub-app.field-schema.ts →
//   @app/o-auth/application (field-schema) → @aurorajs.dev/core-back → core-common ESM.
// The same workaround used in the adapter spec: mock all modules that would trigger the chain.

jest.mock('@api/graphql', () => ({}));
jest.mock('@app/hub/app', () => ({
  HubCreateAppService: class HubCreateAppService {},
  HubFindAppByIdService: class HubFindAppByIdService {},
}));
// Prevent the field-schema cascade
jest.mock('@app/hub/app/domain', () => ({}));
jest.mock('@aurorajs.dev/core-back', () => ({
  ApplySchema: () => (_t: unknown, _k: unknown, d: unknown) => d,
  EmitEvent: () => (_t: unknown, _k: unknown, d: unknown) => d,
  HandlerMeta: class {},
}));

import { HubCreateAppInput } from '@api/graphql';
import { HubCreateAppService, HubFindAppByIdService } from '@app/hub/app';
import { OAUTH_APPLICATION_PROVISIONER } from '@bridges/o-auth/application';
import { BadRequestException, InternalServerErrorException } from '@nestjs/common';
import { EventEmitter2 } from '@nestjs/event-emitter';
import { Test, TestingModule } from '@nestjs/testing';
import { Sequelize } from 'sequelize-typescript';
import { HubCreateAppHandler } from './hub-create-app.handler';

// ——— Test data ———————————————————————————————————————————————————————————————

const APP_ID = 'aaaaaaaa-0000-4000-8000-aaaaaaaaaaaa';
const APP_APPLICATION_ID = 'bbbbbbbb-0000-4000-8000-bbbbbbbbbbbb';
const CLIENT_ID = 'cccccccc-0000-4000-8000-cccccccccccc';
const ISSUER_URL = 'http://localhost:9080';
const FIXED_SECRET = 'deadbeefdeadbeefdeadbeefdeadbeefdeadbeefdeadbeefdeadbeefdeadbeef';

const buildPayload = (overrides: Partial<HubCreateAppInput> = {}): HubCreateAppInput => ({
  id: APP_ID,
  code: 'my-app',
  name: 'My App',
  description: null,
  url: 'https://my-app.example.com',
  icon: null,
  color: null,
  sort: null,
  applicationId: APP_APPLICATION_ID,
  redirectUri: 'https://my-app.example.com/auth/callback',
  isActive: true,
  ...overrides,
});

// ——— Suite ———————————————————————————————————————————————————————————————————

describe('HubCreateAppHandler', () => {
  let handler: HubCreateAppHandler;
  let createService: { main: jest.Mock };
  let findByIdService: { main: jest.Mock };
  let provisioner: { provision: jest.Mock };
  let eventEmitter: { emit: jest.Mock };
  let sequelize: { transaction: jest.Mock };

  /** The callback passed to sequelize.transaction() by the handler */
  let capturedCallback: ((t: unknown) => Promise<unknown>) | undefined;
  const fakeTransaction = Symbol('t') as any;

  beforeEach(async () => {
    capturedCallback = undefined;

    // Run the callback immediately with a fake transaction object
    sequelize = {
      transaction: jest.fn().mockImplementation(async (cb: (t: unknown) => Promise<unknown>) => {
        capturedCallback = cb;
        return cb(fakeTransaction);
      }),
    };

    createService = { main: jest.fn().mockResolvedValue(undefined) };

    // Return a FAKE SEQUELIZE MODEL: data lives in `dataValues`; `toJSON()` returns only that.
    // JSON.stringify() calls toJSON() on objects that have it, so serialization only yields
    // the dataValues — exactly what the real Sequelize model does. This makes the
    // serialization-survival guard (test "d") actually fail when the handler assigns
    // `credentials` as a runtime instance property (outside dataValues) instead of
    // returning a plain-object spread.
    const fakeAppDataValues = {
      id: APP_ID,
      code: 'my-app',
      name: 'My App',
      applicationId: APP_APPLICATION_ID,
      isActive: true,
    };
    const fakeAppModel = {
      dataValues: fakeAppDataValues,
      toJSON() {
        return this.dataValues;
      },
    };
    findByIdService = {
      main: jest.fn().mockResolvedValue(fakeAppModel),
    };
    provisioner = {
      provision: jest.fn().mockResolvedValue({
        applicationId: APP_APPLICATION_ID,
        code: 'my-app',
        secret: FIXED_SECRET,
        redirectUri: 'https://my-app.example.com/auth/callback',
      }),
    };
    eventEmitter = { emit: jest.fn() };

    // Set APP_URL for hubServerUrl resolution
    process.env.APP_URL = ISSUER_URL;

    const module: TestingModule = await Test.createTestingModule({
      providers: [
        HubCreateAppHandler,
        { provide: EventEmitter2, useValue: eventEmitter },
        { provide: HubCreateAppService, useValue: createService },
        { provide: HubFindAppByIdService, useValue: findByIdService },
        { provide: OAUTH_APPLICATION_PROVISIONER, useValue: provisioner },
        { provide: Sequelize, useValue: sequelize },
      ],
    }).compile();

    handler = module.get(HubCreateAppHandler);
  });

  afterEach(() => {
    delete process.env.APP_URL;
  });

  it('(a) persists HubApp and calls provisioner inside the same transaction', async () => {
    await handler.main(buildPayload());

    // Both writes must happen inside the transaction
    expect(sequelize.transaction).toHaveBeenCalledTimes(1);
    expect(createService.main).toHaveBeenCalledWith(
      expect.objectContaining({ id: APP_ID }),
      expect.objectContaining({
        repositoryOptions: expect.objectContaining({ transaction: fakeTransaction }),
      }),
    );
    expect(provisioner.provision).toHaveBeenCalledWith(
      expect.objectContaining({
        applicationId: APP_APPLICATION_ID,
        code: 'my-app',
        redirectUri: 'https://my-app.example.com/auth/callback',
      }),
      expect.objectContaining({ transaction: fakeTransaction }),
    );
  });

  it('(b) rolls back when provisioner throws — HubApp NOT persisted after rollback', async () => {
    const provisionError = new Error('o-auth DB error');
    provisioner.provision.mockRejectedValueOnce(provisionError);

    // sequelize.transaction propagates the error so the whole operation rejects
    await expect(handler.main(buildPayload())).rejects.toThrow('o-auth DB error');

    // createService was called inside the transaction callback
    expect(createService.main).toHaveBeenCalledTimes(1);
    // The transaction itself propagated the rejection (Sequelize rolls back on throw)
    expect(sequelize.transaction).toHaveBeenCalledTimes(1);
  });

  it('(c) rejects a non-absolute redirectUri before opening the transaction', async () => {
    await expect(
      handler.main(buildPayload({ redirectUri: '/relative/path' })),
    ).rejects.toBeInstanceOf(BadRequestException);

    // Transaction must NOT be opened on validation failure
    expect(sequelize.transaction).not.toHaveBeenCalled();
    expect(provisioner.provision).not.toHaveBeenCalled();
  });

  it('(c) rejects a redirectUri with a fragment before opening the transaction', async () => {
    await expect(
      handler.main(buildPayload({ redirectUri: 'https://app.example.com/callback#token' })),
    ).rejects.toBeInstanceOf(BadRequestException);

    expect(sequelize.transaction).not.toHaveBeenCalled();
    expect(provisioner.provision).not.toHaveBeenCalled();
  });

  it('(c) throws InternalServerErrorException when APP_URL is missing before opening the transaction', async () => {
    delete process.env.APP_URL;

    await expect(handler.main(buildPayload())).rejects.toBeInstanceOf(
      InternalServerErrorException,
    );

    // Transaction must NOT be opened when APP_URL is absent
    expect(sequelize.transaction).not.toHaveBeenCalled();
    expect(provisioner.provision).not.toHaveBeenCalled();

    // Restore for subsequent tests
    process.env.APP_URL = ISSUER_URL;
  });

  it('(d) returns the HubApp with one-time credentials bundle', async () => {
    const result = await handler.main(buildPayload());

    expect(result.credentials).toEqual({
      hubServerUrl: ISSUER_URL,
      code: 'my-app',
      secret: FIXED_SECRET,
      redirectUri: 'https://my-app.example.com/auth/callback',
    });
  });

  it('(d) credentials.hubServerUrl uses APP_URL env var (satellite consumes it as OAUTH_HUB_SERVER_URL)', async () => {
    process.env.APP_URL = 'https://hub.custom-domain.com';
    const result = await handler.main(buildPayload());

    expect(result.credentials?.hubServerUrl).toBe('https://hub.custom-domain.com');
  });

  /**
   * Serialization-survival guard — this test would have caught the original bug.
   *
   * Root cause: the handler was assigning `credentials` as a runtime property on
   * a Sequelize model instance. @Format calls JSON.parse(JSON.stringify(record))
   * which triggers .toJSON() → .get({ plain: true }) → only dataValues survive.
   * Runtime-assigned properties outside dataValues are stripped.
   *
   * This test simulates what @Format does by re-serializing the handler result
   * the same way the decorator does. Even with @ApplySchema mocked to a no-op,
   * this assertion fails if credentials is a runtime instance property rather
   * than a plain-object field — the regression cannot hide behind the mock.
   */
  it('(d) credentials bundle survives JSON serialization (guard against @Format stripping)', async () => {
    const result = await handler.main(buildPayload());

    // Simulate the JSON.parse(JSON.stringify()) pass that @Format applies
    const serialized = JSON.parse(JSON.stringify(result));

    expect(serialized.credentials).toBeDefined();
    expect(serialized.credentials.code).toBe('my-app');
    expect(serialized.credentials.secret).toBe(FIXED_SECRET);
    expect(serialized.credentials.redirectUri).toBe('https://my-app.example.com/auth/callback');
    expect(serialized.credentials.hubServerUrl).toBe(ISSUER_URL);
  });

  it('provisioner receives applicationId from the payload', async () => {
    await handler.main(buildPayload({ applicationId: APP_APPLICATION_ID }));

    expect(provisioner.provision).toHaveBeenCalledWith(
      expect.objectContaining({ applicationId: APP_APPLICATION_ID }),
      expect.anything(),
    );
  });

  it('provisioner also receives clientId derived from payload', async () => {
    await handler.main(buildPayload());

    expect(provisioner.provision).toHaveBeenCalledWith(
      expect.objectContaining({ clientId: expect.any(String) }),
      expect.anything(),
    );
  });
});
