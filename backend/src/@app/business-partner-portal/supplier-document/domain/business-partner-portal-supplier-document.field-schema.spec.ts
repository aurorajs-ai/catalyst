// Contract spec for the additional-API `@ApplySchema` emission
// (emit-apply-schema-in-additional-apis-template): drives the REAL decorator,
// over the REAL BusinessPartnerPortalSupplierDocumentFieldSchema, through a
// stub class shaped exactly like the mutation scaffold the template emits
// (payload at argument 0, account at argument 1, constraint?, handlerMeta?).
//
// The five values below are the ones `.backlog/docs/doc-7` section 5 measured
// as ACCEPTED by the undecorated additional-API path today. This spec proves
// the decorated shape rejects every one of them with a 400.
import { IamAccount } from '@api/graphql';
import { ApplySchema, HandlerMeta, QueryStatement } from '@aurorajs.dev/core-back';
import { BadRequestException } from '@nestjs/common';

import { BusinessPartnerPortalSupplierDocumentFieldSchema } from './business-partner-portal-supplier-document.field-schema';

interface StubPayload {
  [key: string]: unknown;
}

class StubAdditionalApiMutationHandler {
  @ApplySchema({ schema: BusinessPartnerPortalSupplierDocumentFieldSchema, operation: 'update' })
  async main(
    payload: StubPayload,
    account?: IamAccount,
    constraint?: QueryStatement,
    handlerMeta?: HandlerMeta,
  ): Promise<{ account?: IamAccount; payload: StubPayload }> {
    return { account, payload };
  }
}

function expectRejectedWithBadRequest(invoke: () => unknown): void {
  let caught: unknown;
  try {
    invoke();
  } catch (error) {
    caught = error;
  }
  expect(caught).toBeInstanceOf(BadRequestException);
  expect((caught as BadRequestException).getStatus()).toBe(400);
}

describe('BusinessPartnerPortalSupplierDocumentFieldSchema — @ApplySchema on the additional-API mutation shape', () => {
  let handler: StubAdditionalApiMutationHandler;
  const fakeAccount = { id: '11111111-1111-4111-8111-111111111111' } as IamAccount;

  beforeEach(() => {
    handler = new StubAdditionalApiMutationHandler();
  });

  describe('the five doc-7 section 5 values rejected by the real pipeline', () => {
    it('rejects a full ISO instant on the date field supplierInvoiceDate', () => {
      expectRejectedWithBadRequest(() =>
        handler.main({ supplierInvoiceDate: '2026-09-17T15:20:41.123Z' }, fakeAccount),
      );
    });

    it('rejects a Date object on the same date field', () => {
      expectRejectedWithBadRequest(() =>
        handler.main({ supplierInvoiceDate: new Date('2026-09-17T15:20:41.123Z') }, fakeAccount),
      );
    });

    it('rejects a scale-3 decimal on supplierInvoiceAmount (decimal[12,2])', () => {
      expectRejectedWithBadRequest(() =>
        handler.main({ supplierInvoiceAmount: 1234.567 }, fakeAccount),
      );
    });

    it('rejects a value outside enumOptions on documentType', () => {
      expectRejectedWithBadRequest(() =>
        handler.main({ documentType: 'NOT_A_REAL_TYPE' }, fakeAccount),
      );
    });

    it('rejects a four-character string on currencyCode (char(3))', () => {
      expectRejectedWithBadRequest(() => handler.main({ currencyCode: 'EURO' }, fakeAccount));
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
    });
  });

  describe('the payloadIndex default of 0 addresses the payload, never the account', () => {
    it('never mutates the account argument', async () => {
      const accountBefore = { ...fakeAccount };
      await handler.main({ currencyCode: 'EUR' }, fakeAccount);
      expect(fakeAccount).toEqual(accountBefore);
    });
  });
});
