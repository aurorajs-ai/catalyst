// Contract spec for the additional-API `@ApplySchema` emission
// (emit-apply-schema-in-additional-apis-template): drives the REAL decorator,
// over the REAL BusinessPartnerPortalSupplierDocumentFieldSchema, through a
// stub class shaped like the mutation scaffold the template emits (payload
// at argument 0, account at argument 1). The scaffold also carries optional
// trailing constraint/handlerMeta arguments; the stub omits them since the
// decorator dispatches on the runtime args array, not the declared arity.
//
// The five values below are the ones `.backlog/docs/doc-7` section 5 measured
// as ACCEPTED by the undecorated additional-API path today. This spec proves
// the decorated shape rejects every one of them with a 400.
import type { Mock } from 'vitest';
import { IamAccount } from '@api/graphql.js';
import { ApplySchema } from '@aurorajs.dev/core-back';
import { BadRequestException } from '@nestjs/common';

import { BusinessPartnerPortalSupplierDocumentFieldSchema } from './business-partner-portal-supplier-document.field-schema.js';

interface StubPayload {
  [key: string]: unknown;
}

interface WriteCollaborator {
  write: (payload: StubPayload) => void;
}

class StubAdditionalApiMutationHandler {
  constructor(private readonly writeCollaborator: WriteCollaborator) {}

  @ApplySchema({ schema: BusinessPartnerPortalSupplierDocumentFieldSchema, operation: 'update' })
  async main(
    payload: StubPayload,
    account?: IamAccount,
  ): Promise<{ account?: IamAccount; payload: StubPayload }> {
    // Stands in for the real handler's write service (persistence, event
    // emission, etc.) — a rejection MUST short-circuit before this runs.
    this.writeCollaborator.write(payload);
    return { account, payload };
  }
}

// `await` is not decoration here: @Sanitize throws synchronously today only because
// applyDecorators leaves its non-async wrapper outermost. Awaiting keeps the helper correct if
// that order ever changes, instead of leaving a rejected promise unhandled.
async function expectRejectedWithBadRequest(invoke: () => unknown): Promise<void> {
  let caught: unknown;
  try {
    await invoke();
  } catch (error) {
    caught = error;
  }
  expect(caught).toBeInstanceOf(BadRequestException);
  expect((caught as BadRequestException).getStatus()).toBe(400);
}

describe('BusinessPartnerPortalSupplierDocumentFieldSchema — @ApplySchema on the additional-API mutation shape', () => {
  let handler: StubAdditionalApiMutationHandler;
  let writeCollaborator: WriteCollaborator & { write: Mock };
  const fakeAccount = { id: '11111111-1111-4111-8111-111111111111' } as IamAccount;

  beforeEach(() => {
    writeCollaborator = { write: vi.fn() };
    handler = new StubAdditionalApiMutationHandler(writeCollaborator);
  });

  describe('the five doc-7 section 5 values rejected by the real pipeline', () => {
    it('rejects a full ISO instant on the date field supplierInvoiceDate', async () => {
      await expectRejectedWithBadRequest(() =>
        handler.main({ supplierInvoiceDate: '2026-09-17T15:20:41.123Z' }, fakeAccount),
      );
      expect(writeCollaborator.write).not.toHaveBeenCalled();
    });

    it('rejects a Date object on the same date field', async () => {
      await expectRejectedWithBadRequest(() =>
        handler.main({ supplierInvoiceDate: new Date('2026-09-17T15:20:41.123Z') }, fakeAccount),
      );
      expect(writeCollaborator.write).not.toHaveBeenCalled();
    });

    it('rejects a scale-3 decimal on supplierInvoiceAmount (decimal[12,2])', async () => {
      await expectRejectedWithBadRequest(() =>
        handler.main({ supplierInvoiceAmount: 1234.567 }, fakeAccount),
      );
      expect(writeCollaborator.write).not.toHaveBeenCalled();
    });

    it('rejects a value outside enumOptions on documentType', async () => {
      await expectRejectedWithBadRequest(() =>
        handler.main({ documentType: 'NOT_A_REAL_TYPE' }, fakeAccount),
      );
      expect(writeCollaborator.write).not.toHaveBeenCalled();
    });

    it('rejects a four-character string on currencyCode (char(3))', async () => {
      await expectRejectedWithBadRequest(() => handler.main({ currencyCode: 'EURO' }, fakeAccount));
      expect(writeCollaborator.write).not.toHaveBeenCalled();
    });
  });

  describe('the write pipeline is SCHEMA-driven, not payload-driven', () => {
    it('reaches the handler body untouched when the payload carries a key the aggregate does not declare', async () => {
      const result = await handler.main(
        { notDeclaredByTheSchema: 'anything goes here' },
        fakeAccount,
      );
      expect(result.payload.notDeclaredByTheSchema).toBe('anything goes here');
    });

    it("leaves a legal payload unchanged, reaching the body with the type handlers' own normalization", async () => {
      const result = await handler.main(
        {
          currencyCode: 'EUR',
          documentType: 'INVOICE',
          supplierInvoiceAmount: 1234.56,
          supplierInvoiceDate: '2026-09-17',
        },
        fakeAccount,
      );
      expect(result.payload).toEqual({
        currencyCode: 'EUR',
        documentType: 'INVOICE',
        supplierInvoiceAmount: 1234.56,
        supplierInvoiceDate: '2026-09-17',
      });
      // Positive control for the five `not.toHaveBeenCalled()` assertions above: without it they
      // would still hold if `write` were never wired into the body at all.
      expect(writeCollaborator.write).toHaveBeenCalledTimes(1);
    });
  });
});
