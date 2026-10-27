// Both delete handlers translate a foreign-key violation (SQLSTATE 23503, surfaced by Drizzle in
// `DrizzleQueryError.cause`) into the translated "mailbox in use" conflict; every other failure
// passes through unchanged. Decorators run for real (@Format masks the returned secrets).
import { ToolsFindMailboxByIdService } from '@app/tools/mailbox/application/find/tools-find-mailbox-by-id.service.js';
import { ToolsGetMailboxesService } from '@app/tools/mailbox/application/get/tools-get-mailboxes.service.js';
import { ConflictException, NotFoundException } from '@nestjs/common';
import { EventEmitter2 } from '@nestjs/event-emitter';
import { Test } from '@nestjs/testing';
import { DrizzleQueryError } from 'drizzle-orm/errors';

import { ToolsDeleteMailboxByIdHandler } from './tools-delete-mailbox-by-id.handler.js';
import { ToolsDeleteMailboxByIdService } from './tools-delete-mailbox-by-id.service.js';
import { ToolsDeleteMailboxesHandler } from './tools-delete-mailboxes.handler.js';
import { ToolsDeleteMailboxesService } from './tools-delete-mailboxes.service.js';

const handlerMeta = { timezone: 'UTC', repositoryOptions: { auditing: null } } as never;
const MAILBOX_ID = 'f47ac10b-58cc-4372-a567-0e02b2c3d479';
const mailbox = { id: MAILBOX_ID, name: 'Supplier invoices', address: 'invoices@acme.example' };

// What Drizzle raises when Postgres refuses the statement: the SQLSTATE and the driver's detail
// (which names the referencing table) live in `cause`.
const foreignKeyViolation = () =>
  new DrizzleQueryError('delete from "tools_mailbox" where ...', [], {
    code: '23503',
    detail:
      'Key (id)=(f47a) is still referenced from table "business_partner_portal_legal_entity".',
  } as unknown as Error);

describe('tools/mailbox delete handlers', () => {
  const eventEmitter = { emit: vi.fn() };
  const deleteByIdService = { main: vi.fn() };
  const findByIdService = { main: vi.fn() };
  const deleteService = { main: vi.fn() };
  const getService = { main: vi.fn() };

  let byId: ToolsDeleteMailboxByIdHandler;
  let bulk: ToolsDeleteMailboxesHandler;

  beforeEach(async () => {
    vi.clearAllMocks();
    findByIdService.main.mockResolvedValue(mailbox);
    getService.main.mockResolvedValue([mailbox]);

    const moduleRef = await Test.createTestingModule({
      providers: [
        ToolsDeleteMailboxByIdHandler,
        ToolsDeleteMailboxesHandler,
        { provide: EventEmitter2, useValue: eventEmitter },
        { provide: ToolsDeleteMailboxByIdService, useValue: deleteByIdService },
        { provide: ToolsFindMailboxByIdService, useValue: findByIdService },
        { provide: ToolsDeleteMailboxesService, useValue: deleteService },
        { provide: ToolsGetMailboxesService, useValue: getService },
      ],
    }).compile();

    byId = moduleRef.get(ToolsDeleteMailboxByIdHandler);
    bulk = moduleRef.get(ToolsDeleteMailboxesHandler);
  });

  describe('delete by id', () => {
    it('deletes an unreferenced mailbox and returns it', async () => {
      deleteByIdService.main.mockResolvedValue(undefined);

      const result = await byId.main(MAILBOX_ID, undefined, handlerMeta);

      expect(result).toMatchObject({ id: MAILBOX_ID });
      expect(deleteByIdService.main).toHaveBeenCalledWith(MAILBOX_ID, undefined, handlerMeta);
    });

    it('still reports an unknown mailbox as not found', async () => {
      findByIdService.main.mockResolvedValue(null);

      await expect(byId.main(MAILBOX_ID, undefined, handlerMeta)).rejects.toBeInstanceOf(
        NotFoundException,
      );
    });

    it('turns a 23503 foreign-key violation into the translated in-use conflict without naming the consumer', async () => {
      deleteByIdService.main.mockRejectedValue(foreignKeyViolation());

      const failure = await byId.main(MAILBOX_ID, undefined, handlerMeta).catch((e: unknown) => e);

      expect(failure).toBeInstanceOf(ConflictException);
      const body = (failure as ConflictException).getResponse();
      expect(body).toMatchObject({
        statusCode: 409,
        translation: 'tools.error.mailboxInUse',
      });
      expect(JSON.stringify(body)).not.toContain('business_partner_portal');
    });

    it('lets any other error through unchanged', async () => {
      const other = new Error('connection lost');
      deleteByIdService.main.mockRejectedValue(other);

      await expect(byId.main(MAILBOX_ID, undefined, handlerMeta)).rejects.toBe(other);
    });

    it('does not mistake another SQLSTATE for an in-use mailbox', async () => {
      const other = new DrizzleQueryError('delete ...', [], { code: '23505' } as unknown as Error);
      deleteByIdService.main.mockRejectedValue(other);

      await expect(byId.main(MAILBOX_ID, undefined, handlerMeta)).rejects.toBe(other);
    });
  });

  describe('bulk delete', () => {
    it('deletes unreferenced mailboxes and returns them', async () => {
      deleteService.main.mockResolvedValue(undefined);

      const result = await bulk.main({}, undefined, handlerMeta);

      expect(result).toHaveLength(1);
      expect(deleteService.main).toHaveBeenCalledTimes(1);
    });

    it('turns a 23503 foreign-key violation into the translated in-use conflict', async () => {
      deleteService.main.mockRejectedValue(foreignKeyViolation());

      const failure = await bulk.main({}, undefined, handlerMeta).catch((e: unknown) => e);

      expect(failure).toBeInstanceOf(ConflictException);
      expect((failure as ConflictException).getResponse()).toMatchObject({
        statusCode: 409,
        translation: 'tools.error.mailboxInUse',
      });
    });

    it('lets any other error through unchanged', async () => {
      const other = new Error('connection lost');
      deleteService.main.mockRejectedValue(other);

      await expect(bulk.main({}, undefined, handlerMeta)).rejects.toBe(other);
    });
  });
});
