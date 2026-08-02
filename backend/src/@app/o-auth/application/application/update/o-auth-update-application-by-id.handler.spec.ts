/**
 * Unit tests for OAuthUpdateApplicationByIdHandler — masked-overwrite guard (D6).
 *
 * The omit-when-untouched guard prevents an admin form from overwriting the stored
 * bcrypt hash when the secret field was not changed.
 *
 * How it actually works:
 *   1. The frontend omits `secret` from the payload when the field is left blank
 *      in edit mode (see ApplicationFormComponent.submit()).
 *   2. The backend's Obj.diffAtomic(payload, storedApplication) computes the delta using
 *      only keys present in `payload`. Because `secret` is absent from `payload`,
 *      it is absent from `dataToUpdate`, so the stored hash is left intact.
 *
 * Note: @ApplySchema fires in TestingModule (catalyst-backend-testing gotcha).
 * - @Sanitize (part of @ApplySchema): if `secret` is present in the payload and is
 *   a non-empty string, it is bcrypt-hashed before main() runs.
 * - @Format (part of @ApplySchema): the returned entity has `secret === undefined`
 *   (field masked on read). This affects the RETURN VALUE of main(), not the stored
 *   application used by findByIdService in the test — see fixture note below.
 *
 * Fixture note: findByIdService returns a stored application whose `secret` is set
 * to a real bcrypt hash string (as it would be in the DB). It is NOT undefined — the
 * @Format masking only applies to values returned through the handler's own @Format
 * decorator on the outgoing result, not to values injected via the mock service.
 *
 * We test: when an update payload omits `secret`, the service receives a payload
 * whose delta does NOT contain `secret`, leaving the stored hash intact.
 */

jest.mock('bcrypt', () => ({
  hashSync: jest.fn((value: string) => `$2b$10$MOCK-HASH-OF-${value}`),
  compareSync: jest.fn(),
}));

import {
  OAuthFindApplicationByIdService,
  OAuthUpdateApplicationByIdService,
} from '@app/o-auth/application';
import { NotFoundException } from '@nestjs/common';
import { EventEmitter2 } from '@nestjs/event-emitter';
import { Test } from '@nestjs/testing';
import { OAuthUpdateApplicationByIdHandler } from './o-auth-update-application-by-id.handler';

describe('OAuthUpdateApplicationByIdHandler — masked-overwrite guard (D6)', () => {
  let handler: OAuthUpdateApplicationByIdHandler;

  const findByIdService = { main: jest.fn() };
  const updateByIdService = { main: jest.fn() };
  const eventEmitter = { emit: jest.fn() };

  // A stored application as it exists in the DB — secret is a real bcrypt hash.
  // @Format masking (secret → undefined) applies to values returned THROUGH the
  // handler's own @ApplySchema decorator on the outgoing result. The mock
  // findByIdService injects this directly, bypassing @Format — so the stored
  // value must be a real hash string, not undefined.
  const APP_ID = 'a0000000-0000-4000-8000-000000000001';
  const STORED_HASH = '$2b$10$STORED-HASH-ALREADY-IN-DB';
  const storedApplication = {
    id: APP_ID,
    code: 'aurora',
    name: 'Aurora',
    secret: STORED_HASH, // a real bcrypt hash — as stored in the DB
    isMaster: true,
    createdAt: '2026-01-01T00:00:00.000Z',
    updatedAt: null,
    deletedAt: null,
  };

  const handlerMeta = {
    timezone: 'UTC',
    repositoryOptions: { auditing: null },
  };

  beforeEach(async () => {
    jest.clearAllMocks();

    const moduleRef = await Test.createTestingModule({
      providers: [
        OAuthUpdateApplicationByIdHandler,
        { provide: EventEmitter2, useValue: eventEmitter },
        { provide: OAuthUpdateApplicationByIdService, useValue: updateByIdService },
        { provide: OAuthFindApplicationByIdService, useValue: findByIdService },
      ],
    }).compile();

    handler = moduleRef.get(OAuthUpdateApplicationByIdHandler);

    // findByIdService returns the stored application as it is in the DB (with a real bcrypt hash)
    findByIdService.main.mockResolvedValue({ ...storedApplication });
    updateByIdService.main.mockResolvedValue(undefined);
  });

  it('(D6-a) updating name without touching secret — service must NOT receive secret in the delta', async () => {
    // Admin form submits: id + name changed, secret OMITTED (not sent in payload).
    // The guard mechanism: Obj.diffAtomic(payload, storedApplication) only iterates keys
    // present in `payload`. Because `secret` is absent from `payload`, it is absent
    // from `dataToUpdate`, so the stored hash is left untouched in the DB.
    const payload = {
      id: APP_ID,
      name: 'Aurora Updated',
      // secret intentionally absent — frontend omit-when-blank guard
    };

    await handler.main(payload as any, undefined, handlerMeta);

    // Obj.diffAtomic result must NOT include `secret` because the key was absent in payload
    const serviceCallArg = updateByIdService.main.mock.calls[0][0];
    expect(serviceCallArg).not.toHaveProperty('secret');
    // Only the changed field flows into the update
    expect(serviceCallArg).toHaveProperty('name', 'Aurora Updated');
  });

  it('(D6-b) updating with a new explicit secret — service receives the new value (bcrypt hashed by @Sanitize)', async () => {
    const NEW_PLAINTEXT = 'new-strong-password-42';

    const payload = {
      id: APP_ID,
      name: 'Aurora Updated',
      secret: NEW_PLAINTEXT,
    };

    await handler.main(payload as any, undefined, handlerMeta);

    // @Sanitize (via @ApplySchema) bcrypt-hashes the plaintext before main() runs.
    // The service receives the hash, not the plaintext.
    const serviceCallArg = updateByIdService.main.mock.calls[0][0];
    expect(serviceCallArg).toHaveProperty('secret');
    // The value must be the bcrypt hash (starts with $2b$), NOT the plaintext
    expect(serviceCallArg.secret).toMatch(/^\$2b\$/);
    expect(serviceCallArg.secret).not.toBe(NEW_PLAINTEXT);
  });

  it('(D6-c) handler throws NotFoundException when application does not exist', async () => {
    findByIdService.main.mockResolvedValue(null);
    // Use valid UUID to pass @Sanitize id validation
    const NONEXISTENT_ID = 'ffffffff-ffff-4fff-bfff-ffffffffffff';

    await expect(
      handler.main({ id: NONEXISTENT_ID } as any, undefined, handlerMeta),
    ).rejects.toThrow(NotFoundException);

    expect(updateByIdService.main).not.toHaveBeenCalled();
  });
});
