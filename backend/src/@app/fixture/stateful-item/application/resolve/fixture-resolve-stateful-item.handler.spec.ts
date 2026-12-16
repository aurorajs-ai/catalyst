import { DRIZZLE_CONNECTION } from '@aurorajs.dev/core-back';
import {
  AUTOMATION_STATE_MACHINE_READER,
  AUTOMATION_STATE_MACHINE_TRANSITIONER,
} from '@bridges/automation/state-machine/index.js';
import {
  STORAGE_ACCOUNT_FILE_MANAGER,
  STORAGE_ACCOUNT_VISIBILITY,
} from '@bridges/storage-account/file-manager/index.js';
import { STORAGE_ACCOUNT_SIGNED_URL } from '@bridges/storage-account/signed-url/index.js';
import { BadRequestException, NotFoundException } from '@nestjs/common';
import { EventEmitter2 } from '@nestjs/event-emitter';
import { Test } from '@nestjs/testing';
import { Readable } from 'node:stream';
import { FixtureDrizzleStatefulItemRepository } from '../../infrastructure/drizzle/fixture-drizzle-stateful-item.repository.js';
import { FixtureFindStatefulItemByIdService } from '../find/fixture-find-stateful-item-by-id.service.js';
import { FixtureUpdateStatefulItemByIdService } from '../update/fixture-update-stateful-item-by-id.service.js';
import { FixtureResolveStatefulItemHandler } from './fixture-resolve-stateful-item.handler.js';

const ITEM_ID = '11111111-1111-4111-8111-111111111111';
const ERROR_STATE_ID = '22222222-2222-4222-8222-222222222222';
const READY_STATE_ID = '33333333-3333-4333-8333-333333333333';
const MAX_BYTES = 10 * 1024 * 1024;

const JPEG = Buffer.from([0xff, 0xd8, 0xff, 0xe0, 0x00, 0x10, 0x4a, 0x46, 0x49, 0x46]);
const PNG = Buffer.from([0x89, 0x50, 0x4e, 0x47, 0x0d, 0x0a, 0x1a, 0x0a, 0x00, 0x00]);
const WEBP = Buffer.concat([
  Buffer.from('RIFF', 'latin1'),
  Buffer.from([0x1a, 0x00, 0x00, 0x00]),
  Buffer.from('WEBP', 'latin1'),
]);

const photoOf = (bytes: Buffer, mimetype = 'image/jpeg', filename = 'camera.jpg') => ({
  stream: Readable.from([bytes]),
  filename,
  mimetype,
});

describe('FixtureResolveStatefulItemHandler', () => {
  const tx = { marker: 'RESOLVE_TX' };
  const account = { id: 'account-1', roles: [{ id: 'role-1' }] };
  const storedDescriptor = {
    id: 'file-1',
    originFilename: 'camera.jpg',
    filename: 'file-1.jpg',
    mimetype: 'image/jpeg',
    extension: '.jpg',
    relativePathSegments: ['fixture', 'stateful-item', ITEM_ID],
    url: '/storage/private/file-1.jpg',
    isUploaded: true,
    visibility: 'private',
  };

  const findByIdService = { main: vi.fn() };
  const repository = { findByIdForUpdate: vi.fn() };
  const updateByIdService = { main: vi.fn() };
  const transitioner = { enter: vi.fn(), transition: vi.fn() };
  const reader = { findStateByCode: vi.fn() };
  const fileManager = { uploadFiles: vi.fn(), deleteFile: vi.fn(), readFile: vi.fn() };
  const signedUrl = { signReadUrl: vi.fn() };
  const eventEmitter = { emit: vi.fn() };
  const db = {
    transaction: vi.fn(async (callback: (t: unknown) => Promise<unknown>) => callback(tx)),
  };

  let handler: FixtureResolveStatefulItemHandler;

  const resolve = (overrides: Record<string, unknown> = {}) =>
    handler.main(
      { id: ITEM_ID, quantity: 3, photo: photoOf(JPEG), ...overrides } as never,
      { currentAccount: account } as never,
    );

  beforeEach(async () => {
    vi.clearAllMocks();
    repository.findByIdForUpdate.mockResolvedValue({
      id: ITEM_ID,
      code: 'A',
      stateId: ERROR_STATE_ID,
      quantity: null,
      photo: null,
    });
    findByIdService.main.mockResolvedValue({ id: ITEM_ID, stateId: READY_STATE_ID });
    updateByIdService.main.mockResolvedValue(undefined);
    reader.findStateByCode.mockResolvedValue({ id: READY_STATE_ID, code: 'READY' });
    transitioner.transition.mockResolvedValue({ id: READY_STATE_ID, code: 'READY' });
    fileManager.uploadFiles.mockResolvedValue([storedDescriptor]);
    fileManager.deleteFile.mockResolvedValue(undefined);
    signedUrl.signReadUrl.mockImplementation((url: string) => `${url}?signature=abc`);

    const moduleRef = await Test.createTestingModule({
      providers: [
        FixtureResolveStatefulItemHandler,
        { provide: EventEmitter2, useValue: eventEmitter },
        { provide: FixtureFindStatefulItemByIdService, useValue: findByIdService },
        { provide: FixtureDrizzleStatefulItemRepository, useValue: repository },
        { provide: FixtureUpdateStatefulItemByIdService, useValue: updateByIdService },
        { provide: DRIZZLE_CONNECTION, useValue: db },
        { provide: AUTOMATION_STATE_MACHINE_TRANSITIONER, useValue: transitioner },
        { provide: AUTOMATION_STATE_MACHINE_READER, useValue: reader },
        { provide: STORAGE_ACCOUNT_FILE_MANAGER, useValue: fileManager },
        { provide: STORAGE_ACCOUNT_SIGNED_URL, useValue: signedUrl },
      ],
    }).compile();

    handler = moduleRef.get(FixtureResolveStatefulItemHandler);
  });

  describe('success', () => {
    it('stores the photo as private, then moves to READY and saves the fields in one transaction', async () => {
      await resolve();

      const [files, props] = fileManager.uploadFiles.mock.calls[0];
      expect(props.visibility).toBe(STORAGE_ACCOUNT_VISIBILITY.PRIVATE);
      expect(files).toHaveLength(1);

      expect(reader.findStateByCode).toHaveBeenCalledWith(
        'FixtureStatefulItem',
        'stateId',
        'READY',
      );

      const [
        entityType,
        field,
        itemId,
        fromStateId,
        toStateId,
        isAutomatic,
        passedAccount,
        options,
      ] = transitioner.transition.mock.calls[0];
      expect(entityType).toBe('FixtureStatefulItem');
      expect(field).toBe('stateId');
      expect(itemId).toBe(ITEM_ID);
      expect(fromStateId).toBe(ERROR_STATE_ID);
      expect(toStateId).toBe(READY_STATE_ID);
      expect(isAutomatic).toBe(false);
      expect(passedAccount).toBe(account);
      expect(options.transaction).toBe(tx);

      const [persisted, , meta] = updateByIdService.main.mock.calls[0];
      expect(persisted).toEqual({
        id: ITEM_ID,
        stateId: READY_STATE_ID,
        quantity: 3,
        photo: storedDescriptor,
      });
      expect(meta.repositoryOptions.transaction).toBe(tx);

      expect(fileManager.uploadFiles.mock.invocationCallOrder[0]).toBeLessThan(
        db.transaction.mock.invocationCallOrder[0],
      );
      expect(transitioner.transition.mock.invocationCallOrder[0]).toBeLessThan(
        updateByIdService.main.mock.invocationCallOrder[0],
      );
      expect(fileManager.deleteFile).not.toHaveBeenCalled();
    });

    it('reads the stored state with a row lock inside the transaction and never trusts a state sent by the client', async () => {
      await resolve({ stateId: 'client-state', fromStateId: 'client-state', toStateId: 'x' });

      expect(repository.findByIdForUpdate).toHaveBeenCalledWith(ITEM_ID, { transaction: tx });
      expect(repository.findByIdForUpdate.mock.invocationCallOrder[0]).toBeGreaterThan(
        db.transaction.mock.invocationCallOrder[0],
      );
      expect(repository.findByIdForUpdate.mock.invocationCallOrder[0]).toBeLessThan(
        transitioner.transition.mock.invocationCallOrder[0],
      );
      expect(transitioner.transition.mock.calls[0][3]).toBe(ERROR_STATE_ID);
      expect(transitioner.transition.mock.calls[0][4]).toBe(READY_STATE_ID);
      expect(updateByIdService.main.mock.calls[0][0].stateId).toBe(READY_STATE_ID);
    });

    it('looks the target state up before the transaction: a read inside it takes a second pool connection', async () => {
      await resolve();

      expect(reader.findStateByCode.mock.invocationCallOrder[0]).toBeLessThan(
        db.transaction.mock.invocationCallOrder[0],
      );
    });

    it('returns the item with a signed photo url, never the stored reference', async () => {
      findByIdService.main.mockResolvedValueOnce({
        id: ITEM_ID,
        stateId: READY_STATE_ID,
        quantity: 3,
        photo: storedDescriptor,
      });

      const result = await resolve();

      expect(result.photo.url).toBe('/storage/private/file-1.jpg?signature=abc');
      expect(signedUrl.signReadUrl).toHaveBeenCalledWith(
        '/storage/private/file-1.jpg',
        expect.any(Number),
      );
    });

    it.each([
      ['image/jpeg', JPEG, '.jpg'],
      ['image/png', PNG, '.png'],
      ['image/webp', WEBP, '.webp'],
    ])(
      'accepts %s and pins the stored name and type to what the bytes are',
      async (mimetype, bytes, extension) => {
        // The client declares a different type and a hostile name: neither is trusted.
        await resolve({ photo: photoOf(bytes, 'application/pdf', 'evil.svg') });

        const [[file]] = fileManager.uploadFiles.mock.calls[0];
        expect(file.file.mimetype).toBe(mimetype);
        expect(file.file.filename.endsWith(extension)).toBe(true);
        expect(file.relativePathSegments).toEqual(['fixture', 'stateful-item', ITEM_ID]);
      },
    );

    it('accepts a file of exactly 10 MB', async () => {
      const bytes = Buffer.concat([JPEG, Buffer.alloc(MAX_BYTES - JPEG.length)]);

      await resolve({ photo: photoOf(bytes) });

      expect(fileManager.uploadFiles).toHaveBeenCalledTimes(1);
    });
  });

  describe('invalid quantity', () => {
    it.each([
      ['zero', 0],
      ['negative', -2],
      ['fractional', 1.5],
      ['NaN', Number.NaN],
      ['a string', '3'],
      ['beyond the column range', 2_147_483_648],
      ['missing', undefined],
    ])('rejects %s without storing anything', async (_label, quantity) => {
      await expect(resolve({ quantity })).rejects.toThrow(BadRequestException);

      expect(fileManager.uploadFiles).not.toHaveBeenCalled();
      expect(db.transaction).not.toHaveBeenCalled();
      expect(updateByIdService.main).not.toHaveBeenCalled();
    });
  });

  describe('invalid file', () => {
    it.each([
      ['text declared as an image', Buffer.from('definitely not an image'), 'image/png'],
      ['an SVG declared as a JPEG', Buffer.from('<svg onload="x()"></svg>'), 'image/jpeg'],
      ['a PDF declared as a PNG', Buffer.from('%PDF-1.7 ....'), 'image/png'],
      ['a GIF', Buffer.from('GIF89a......'), 'image/gif'],
      ['an RIFF file that is not WebP', Buffer.from('RIFF....WAVE'), 'image/webp'],
      ['an empty file', Buffer.alloc(0), 'image/jpeg'],
    ])('rejects %s by its bytes without storing anything', async (_label, bytes, declared) => {
      await expect(resolve({ photo: photoOf(bytes, declared) })).rejects.toThrow(
        BadRequestException,
      );

      expect(fileManager.uploadFiles).not.toHaveBeenCalled();
      expect(db.transaction).not.toHaveBeenCalled();
    });

    it('rejects a file larger than 10 MB without storing anything', async () => {
      const bytes = Buffer.concat([JPEG, Buffer.alloc(MAX_BYTES - JPEG.length + 1)]);

      await expect(resolve({ photo: photoOf(bytes) })).rejects.toThrow(BadRequestException);

      expect(fileManager.uploadFiles).not.toHaveBeenCalled();
      expect(db.transaction).not.toHaveBeenCalled();
    });

    it('stops reading an oversized stream instead of buffering all of it', async () => {
      let produced = 0;
      const endless = new Readable({
        read() {
          produced += 1_048_576;
          this.push(
            produced === 1_048_576
              ? Buffer.concat([JPEG, Buffer.alloc(1_048_576 - JPEG.length)])
              : Buffer.alloc(1_048_576),
          );
        },
      });

      await expect(
        resolve({ photo: { stream: endless, filename: 'x.jpg', mimetype: 'image/jpeg' } }),
      ).rejects.toThrow(BadRequestException);

      expect(produced).toBeLessThan(MAX_BYTES * 2);
    });

    it('rejects a request without a photo', async () => {
      await expect(resolve({ photo: undefined })).rejects.toThrow(BadRequestException);

      expect(fileManager.uploadFiles).not.toHaveBeenCalled();
    });
  });

  describe('rejections by the state machine', () => {
    it('unauthorized role: keeps the item untouched, deletes the stored photo and returns the original error', async () => {
      const forbidden = new BadRequestException('stateMachineTransitionForbidden');
      transitioner.transition.mockRejectedValue(forbidden);

      await expect(resolve()).rejects.toBe(forbidden);

      expect(updateByIdService.main).not.toHaveBeenCalled();
      expect(fileManager.deleteFile).toHaveBeenCalledWith({
        filename: storedDescriptor.filename,
        relativePathSegments: storedDescriptor.relativePathSegments,
        containerName: undefined,
        visibility: 'private',
      });
    });

    it('state changed meanwhile: the port is called with the STORED state and its rejection stops everything', async () => {
      repository.findByIdForUpdate.mockResolvedValue({ id: ITEM_ID, stateId: READY_STATE_ID });
      const notFound = new BadRequestException('stateMachineManualTransitionNotFound');
      transitioner.transition.mockRejectedValue(notFound);

      await expect(resolve()).rejects.toBe(notFound);

      expect(transitioner.transition.mock.calls[0][3]).toBe(READY_STATE_ID);
      expect(updateByIdService.main).not.toHaveBeenCalled();
      expect(fileManager.deleteFile).toHaveBeenCalledTimes(1);
    });

    it('the item does not exist: deletes the stored photo and answers not found', async () => {
      repository.findByIdForUpdate.mockResolvedValue(undefined);

      await expect(resolve()).rejects.toThrow(NotFoundException);

      expect(transitioner.transition).not.toHaveBeenCalled();
      expect(fileManager.deleteFile).toHaveBeenCalledTimes(1);
    });

    it('the READY state is missing from the machine: nothing changes and the photo is deleted', async () => {
      reader.findStateByCode.mockResolvedValue(null);

      await expect(resolve()).rejects.toThrow();

      expect(transitioner.transition).not.toHaveBeenCalled();
      expect(updateByIdService.main).not.toHaveBeenCalled();
      expect(fileManager.deleteFile).toHaveBeenCalledTimes(1);
    });
  });

  describe('photo cleanup', () => {
    it('deletes the stored photo when saving the fields fails after the port accepted', async () => {
      const failure = new Error('write failed');
      updateByIdService.main.mockRejectedValue(failure);

      await expect(resolve()).rejects.toBe(failure);

      expect(fileManager.deleteFile).toHaveBeenCalledTimes(1);
    });

    it('returns the ORIGINAL error when the deletion fails too', async () => {
      const original = new BadRequestException('stateMachineTransitionForbidden');
      transitioner.transition.mockRejectedValue(original);
      fileManager.deleteFile.mockRejectedValue(new Error('storage down'));

      await expect(resolve()).rejects.toBe(original);

      expect(fileManager.deleteFile).toHaveBeenCalledTimes(1);
    });

    it('does not delete a photo that was never stored', async () => {
      fileManager.uploadFiles.mockRejectedValue(new Error('upload failed'));

      await expect(resolve()).rejects.toThrow('upload failed');

      expect(fileManager.deleteFile).not.toHaveBeenCalled();
      expect(db.transaction).not.toHaveBeenCalled();
    });

    it('does not delete the photo after a successful commit, even if reading the result fails', async () => {
      findByIdService.main.mockRejectedValueOnce(new Error('read failed'));

      await expect(resolve()).rejects.toThrow('read failed');

      expect(fileManager.deleteFile).not.toHaveBeenCalled();
    });
  });
});
