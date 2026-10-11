import '@angular/compiler';
import { TestBed } from '@angular/core/testing';
import { Apollo } from 'apollo-angular';
import { firstValueFrom, of } from 'rxjs';
import { beforeEach, describe, expect, it, vi } from 'vitest';
import {
  previewPurchaseInvoiceHeaderQuery,
  savePurchaseInvoiceHeaderMutation,
} from './purchase-invoice-header.graphql';
import {
  previewPurchaseInvoiceReview,
  readSupplierDocumentFileUrl,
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
});
