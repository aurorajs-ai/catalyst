import '@angular/compiler';
import { TestBed } from '@angular/core/testing';
import { Apollo } from 'apollo-angular';
import { firstValueFrom, of } from 'rxjs';
import { beforeEach, describe, expect, it, vi } from 'vitest';
import {
  acceptReviewPurchaseInvoiceHeaderMutation,
  findByIdQuery,
  forceDuplicatePurchaseInvoiceHeaderMutation,
  previewPurchaseInvoiceHeaderQuery,
  releaseHoldPurchaseInvoiceHeaderMutation,
  reprocessPurchaseInvoiceHeaderMutation,
  savePurchaseInvoiceHeaderMutation,
} from './purchase-invoice-header.graphql';
import {
  acceptReviewPurchaseInvoice,
  forceDuplicatePurchaseInvoice,
  previewPurchaseInvoiceReview,
  readBillingAddressesOfSupplier,
  readPurchaseInvoiceForReview,
  readPurchaseTaxCatalog,
  readSupplierDocumentFileUrl,
  readSuppliersOfLegalEntity,
  releaseHoldPurchaseInvoice,
  reprocessPurchaseInvoice,
  savePurchaseInvoiceReview,
} from './purchase-invoice-review.fetcher';

/** Apollo is faked at the `Apollo` level: what is pinned is what reaches it. */
describe('purchase-invoice-review.fetcher', () => {
  const query = vi.fn();
  const mutate = vi.fn();

  beforeEach(() => {
    query.mockReset();
    mutate.mockReset();
    TestBed.configureTestingModule({
      providers: [{ provide: Apollo, useValue: { query, mutate } }],
    });
  });

  const inContext = <T>(fn: () => T): T => TestBed.runInInjectionContext(fn);

  const savePayload = {
    id: 'inv-1',
    hasManualTaxAmounts: false,
    isSupplierSelected: true,
    isLegalEntitySelected: false,
    customFieldValues: [],
    positions: [],
    taxBreakdownAmounts: [],
  };

  it('sends the preview payload as the query variable, bypassing the cache, and returns the derived preview', async () => {
    const preview = { subtotal: 100 };
    query.mockReturnValue(
      of({ data: { businessPartnerPortalPreviewPurchaseInvoiceHeader: preview } }),
    );
    const payload = {
      id: 'inv-1',
      hasManualTaxAmounts: false,
      positions: [],
      taxBreakdownAmounts: [],
    };

    const result = await firstValueFrom(inContext(() => previewPurchaseInvoiceReview(payload)));

    expect(query).toHaveBeenCalledWith(
      expect.objectContaining({
        query: previewPurchaseInvoiceHeaderQuery,
        variables: { payload },
        fetchPolicy: 'network-only',
      }),
    );
    expect(result).toBe(preview);
  });

  it('sends the save payload as the mutation variable and returns the saved invoice', async () => {
    const saved = { id: 'inv-1' };
    mutate.mockReturnValue(of({ data: { businessPartnerPortalSavePurchaseInvoiceHeader: saved } }));

    const result = await firstValueFrom(inContext(() => savePurchaseInvoiceReview(savePayload)));

    expect(mutate).toHaveBeenCalledWith(
      expect.objectContaining({
        mutation: savePurchaseInvoiceHeaderMutation,
        variables: { payload: savePayload },
      }),
    );
    expect(result).toBe(saved);
  });

  it('fails the save when the server answers no invoice', async () => {
    mutate.mockReturnValue(of({ data: { businessPartnerPortalSavePurchaseInvoiceHeader: null } }));

    await expect(
      firstValueFrom(inContext(() => savePurchaseInvoiceReview(savePayload))),
    ).rejects.toThrow();
  });

  describe('readSupplierDocumentFileUrl', () => {
    it('reads the document by id bypassing the cache, so every read signs a fresh URL', async () => {
      query.mockReturnValue(
        of({
          data: {
            object: { id: 'doc-1', file: { url: 'https://files.test/doc.pdf?sig=abc' } },
          },
        }),
      );

      const url = await firstValueFrom(inContext(() => readSupplierDocumentFileUrl('doc-1')));

      expect(url).toBe('https://files.test/doc.pdf?sig=abc');
      expect(query).toHaveBeenCalledWith(
        expect.objectContaining({ variables: { id: 'doc-1' }, fetchPolicy: 'network-only' }),
      );
    });

    it('answers null when the document has no file url', async () => {
      query.mockReturnValue(of({ data: { object: { id: 'doc-1', file: null } } }));

      expect(
        await firstValueFrom(inContext(() => readSupplierDocumentFileUrl('doc-1'))),
      ).toBeNull();
    });
  });

  describe('readSuppliersOfLegalEntity', () => {
    it('filters the business partners by the legal entity they are assigned to', async () => {
      const suppliers = [{ id: 'bp-1', externalId: 'S-1', tin: 'B1' }];
      query.mockReturnValue(of({ data: { objects: suppliers } }));

      const result = await firstValueFrom(inContext(() => readSuppliersOfLegalEntity('le-1', '')));

      expect(result).toBe(suppliers);
      const { variables } = query.mock.calls[0][0];
      expect(variables.query.where).toEqual({ legalEntities: { id: { eq: 'le-1' } } });
      expect(variables.query.limit).toBeGreaterThan(0);
      // The name lives in the tenant of the business partner: it must be loaded and sorted by.
      expect(variables.constraint).toEqual({ relations: { tenant: true } });
      expect(variables.query.order).toEqual([{ field: 'tenant.name', dir: 'asc' }]);
    });

    it('adds the typed text as a name or tax id search', async () => {
      query.mockReturnValue(of({ data: { objects: [] } }));

      await firstValueFrom(inContext(() => readSuppliersOfLegalEntity('le-1', 'B12')));

      expect(query.mock.calls[0][0].variables.query.where).toEqual({
        and: [
          { legalEntities: { id: { eq: 'le-1' } } },
          { or: [{ tenant: { name: { iLike: '%B12%' } } }, { tin: { iLike: '%B12%' } }] },
        ],
      });
    });
  });

  describe('readBillingAddressesOfSupplier', () => {
    it('asks for the active billing addresses of the supplier, in row id order', async () => {
      const addresses = [{ rowId: 1, countryId: 'country-it', isPrimary: true }];
      query.mockReturnValue(of({ data: { objects: addresses } }));

      const result = await firstValueFrom(inContext(() => readBillingAddressesOfSupplier('bp-1')));

      expect(result).toBe(addresses);
      const { variables } = query.mock.calls[0][0];
      expect(variables.query.where).toEqual({
        businessPartnerId: { eq: 'bp-1' },
        type: { eq: 'BILLING' },
        isActive: { eq: true },
      });
      expect(variables.query.order).toEqual([{ field: 'rowId', dir: 'asc' }]);
    });
  });

  describe('readPurchaseTaxCatalog', () => {
    it('asks for the active purchase taxes of the country', async () => {
      const taxes = [{ id: 'tax-21', name: 'VAT', percentage: 21 }];
      query.mockReturnValue(of({ data: { objects: taxes } }));

      const result = await firstValueFrom(inContext(() => readPurchaseTaxCatalog('country-es')));

      expect(result).toBe(taxes);
      expect(query.mock.calls[0][0].variables.query.where).toEqual({
        countryId: { eq: 'country-es' },
        scope: { eq: 'PURCHASES' },
        isActive: { eq: true },
      });
    });

    it('requests the tax group relation, which the backend fills only when asked', async () => {
      query.mockReturnValue(of({ data: { objects: [] } }));

      await firstValueFrom(inContext(() => readPurchaseTaxCatalog('country-es')));

      expect(query.mock.calls[0][0].variables.query.relations).toEqual({ taxGroup: true });
    });
  });

  describe('readPurchaseInvoiceForReview', () => {
    it('re-reads the invoice by id with the relations of the detail, bypassing the cache', async () => {
      const fresh = { id: 'inv-1', supplierInvoiceNumber: 'AS-STORED' };
      query.mockReturnValue(of({ data: { object: fresh } }));

      const result = await firstValueFrom(inContext(() => readPurchaseInvoiceForReview('inv-1')));

      expect(result).toBe(fresh);
      const request = query.mock.calls[0][0];
      expect(request.query).toBe(findByIdQuery);
      expect(request.fetchPolicy).toBe('network-only');
      expect(request.variables.id).toBe('inv-1');
      expect(Object.keys(request.variables.constraint.relations)).toEqual(
        expect.arrayContaining(['positions', 'taxBreakdowns', 'stateHistories', 'traces']),
      );
    });
  });

  describe.each([
    {
      name: 'reprocessPurchaseInvoice',
      run: reprocessPurchaseInvoice,
      mutation: reprocessPurchaseInvoiceHeaderMutation,
      field: 'businessPartnerPortalReprocessPurchaseInvoiceHeader',
    },
    {
      name: 'forceDuplicatePurchaseInvoice',
      run: forceDuplicatePurchaseInvoice,
      mutation: forceDuplicatePurchaseInvoiceHeaderMutation,
      field: 'businessPartnerPortalForceDuplicatePurchaseInvoiceHeader',
    },
    {
      name: 'acceptReviewPurchaseInvoice',
      run: acceptReviewPurchaseInvoice,
      mutation: acceptReviewPurchaseInvoiceHeaderMutation,
      field: 'businessPartnerPortalAcceptReviewPurchaseInvoiceHeader',
    },
    {
      name: 'releaseHoldPurchaseInvoice',
      run: releaseHoldPurchaseInvoice,
      mutation: releaseHoldPurchaseInvoiceHeaderMutation,
      field: 'businessPartnerPortalReleaseHoldPurchaseInvoiceHeader',
    },
  ])('$name', ({ run, mutation, field }) => {
    it('sends only the invoice id as the payload and returns the invoice', async () => {
      const answered = { id: 'inv-1' };
      mutate.mockReturnValue(of({ data: { [field]: answered } }));

      const result = await firstValueFrom(inContext(() => run('inv-1')));

      expect(mutate).toHaveBeenCalledWith(
        expect.objectContaining({ mutation, variables: { payload: { id: 'inv-1' } } }),
      );
      expect(result).toBe(answered);
    });

    it('fails when the operation answers no invoice', async () => {
      mutate.mockReturnValue(of({ data: { [field]: null } }));

      await expect(firstValueFrom(inContext(() => run('inv-1')))).rejects.toThrow();
    });
  });

  it('uses four different mutations, one per flow action', () => {
    expect(
      new Set([
        reprocessPurchaseInvoiceHeaderMutation,
        forceDuplicatePurchaseInvoiceHeaderMutation,
        acceptReviewPurchaseInvoiceHeaderMutation,
        releaseHoldPurchaseInvoiceHeaderMutation,
      ]).size,
    ).toBe(4);
  });
});
