/**
 * The review screen container: it opens read-only, and Modificar / Guardar / Cancelar move the
 * whole invoice between read-only and edit. Apollo is faked at the `Apollo` level.
 */
import '@angular/compiler';
import { TestBed, type ComponentFixture } from '@angular/core/testing';
import { By } from '@angular/platform-browser';
import { ActivatedRoute, provideRouter } from '@angular/router';
import { CustomFieldCatalogService } from '@aurora';
import { PDF_VIEWER_ENGINE, type PdfViewerEngine } from '@aurora/components/pdf-viewer';
import { TranslocoTestingModule } from '@jsverse/transloco';
import { toast } from '@spartan-ng/brain/sonner';
import {
  type BusinessPartnerPortalLegalEntity,
  type BusinessPartnerPortalPaymentMethod,
  type BusinessPartnerPortalPurchaseInvoiceHeader,
  type FiscalPosition,
} from '@src/src/app/aurora.types';
import { Apollo } from 'apollo-angular';
import { of, Subject, throwError } from 'rxjs';
import scopeEn from '../../../../../../../../public/i18n/business-partner-portal/en.json';
import {
  findByIdQuery,
  previewPurchaseInvoiceHeaderQuery,
  savePurchaseInvoiceHeaderMutation,
  transitionPurchaseInvoiceHeaderMutation,
} from '../data-access/purchase-invoice-header.graphql';
import { PurchaseInvoiceDocumentPanel } from '../ui/purchase-invoice-document-panel.component';
import PurchaseInvoiceHeaderDetailComponent from './purchase-invoice-header-detail.component';
import { PurchaseInvoiceHeaderTimeline } from './purchase-invoice-header-timeline.component';

// jsdom has no scrollIntoView / ResizeObserver / IntersectionObserver, which the controls use.
Element.prototype.scrollIntoView ??= () => undefined;
globalThis.ResizeObserver ??= class {
  observe() {}
  unobserve() {}
  disconnect() {}
};
globalThis.IntersectionObserver ??= class {
  observe() {}
  unobserve() {}
  disconnect() {}
  takeRecords() {
    return [];
  }
} as unknown as typeof IntersectionObserver;

const invoice = (
  overrides: Partial<BusinessPartnerPortalPurchaseInvoiceHeader> = {},
): BusinessPartnerPortalPurchaseInvoiceHeader =>
  ({
    id: 'inv-1',
    invoiceNumber: 'PINV-2026-0001',
    legalEntityId: 'le-1',
    businessPartnerId: null,
    businessPartner: null,
    supplierInvoiceNumber: 'SI-LOADED',
    supplierLegalName: 'IONOS SE',
    supplierTin: 'B-COPY-111',
    invoiceDate: '2026-09-01T00:00:00.000Z',
    paymentMethodId: 'pm-1',
    fiscalPositionId: 'fp-1',
    notes: null,
    currencyCode: 'EUR',
    hasManualTaxAmounts: false,
    subtotal: 100,
    taxAmount: 21,
    totalAmount: 121,
    state: { name: 'In review', category: { code: 'REVIEW' } },
    customFieldValues: [],
    traces: [],
    stateHistories: [
      {
        id: 'sh-1',
        isAutomatic: true,
        createdAt: '2026-09-01T10:00:00.000Z',
        fromState: null,
        toState: { id: 's-1', name: 'In review', color: 'amber' },
      },
    ],
    supplierDocument: {
      id: 'doc-1',
      documentNumber: 'SDOC-1',
      status: 'LINKED',
      file: { url: 'https://files.test/doc.pdf', mimetype: 'application/pdf' },
    },
    positions: [
      {
        id: 'pos-1',
        positionNumber: 1,
        description: 'Hosting',
        quantity: 1,
        unitPrice: 100,
        productCode: null,
        positionTotal: 100,
        taxes: [],
        customFieldValues: [],
      },
    ],
    taxBreakdowns: [],
    ...overrides,
  }) as unknown as BusinessPartnerPortalPurchaseInvoiceHeader;

const pdfEngine: PdfViewerEngine = {
  load: () => ({
    promise: new Promise<never>(() => undefined),
    destroy: () => Promise.resolve(),
  }),
  createViewer: async () => ({
    show: () => undefined,
    clear: () => undefined,
    goToPage: () => undefined,
    zoomIn: () => undefined,
    zoomOut: () => undefined,
    destroy: () => undefined,
  }),
};

function setup(
  loaded = invoice(),
  mutate: (request: { variables: { payload: Record<string, unknown> } }) => unknown = () =>
    of({ data: { businessPartnerPortalSavePurchaseInvoiceHeader: invoice() } }),
  reread: BusinessPartnerPortalPurchaseInvoiceHeader | Error = loaded,
) {
  const apollo = {
    query: vi.fn((request: { query: unknown; variables?: { id?: string } }) => {
      if (request.query === previewPurchaseInvoiceHeaderQuery) {
        return of({ data: { businessPartnerPortalPreviewPurchaseInvoiceHeader: null } });
      }
      if (request.query === findByIdQuery) {
        return reread instanceof Error
          ? throwError(() => reread)
          : of({ data: { object: reread } });
      }
      // The supplier document read that signs a new file url.
      if (request.variables?.id === 'doc-1') {
        return of({
          data: {
            object: { id: 'doc-1', file: { url: 'https://files.test/doc.pdf?sig=renewed' } },
          },
        });
      }

      return of({ data: { objects: [] } });
    }),
    mutate: vi.fn(mutate),
  };
  TestBed.configureTestingModule({
    imports: [
      PurchaseInvoiceHeaderDetailComponent,
      TranslocoTestingModule.forRoot({
        langs: {
          en: {
            'business-partner-portal': scopeEn,
            Saved: { M: 'Saved' },
            Successfully: 'successfully',
          },
        },
        translocoConfig: { defaultLang: 'en', availableLangs: ['en'] },
      }),
    ],
    providers: [
      provideRouter([]),
      { provide: Apollo, useValue: apollo },
      { provide: PDF_VIEWER_ENGINE, useValue: pdfEngine },
      {
        provide: ActivatedRoute,
        useValue: {
          snapshot: {
            data: {
              item: {
                item: loaded,
                legalEntityOptions: [
                  { id: 'le-1', name: 'Acme SL', countryId: 'country-es' },
                ] as BusinessPartnerPortalLegalEntity[],
                fiscalPositionOptions: [
                  { id: 'fp-1', name: 'Domestic purchase' },
                ] as FiscalPosition[],
                paymentMethodOptions: [
                  { id: 'pm-1', name: 'Bank transfer' },
                ] as BusinessPartnerPortalPaymentMethod[],
              },
            },
          },
        },
      },
      { provide: CustomFieldCatalogService, useValue: { fetch: () => of({ groups: [] }) } },
    ],
  });
  const fixture = TestBed.createComponent(PurchaseInvoiceHeaderDetailComponent);

  return { fixture, apollo };
}

const settle = async (fixture: ComponentFixture<unknown>) => {
  fixture.detectChanges();
  await fixture.whenStable();
  fixture.detectChanges();
};

const el = (fixture: ComponentFixture<unknown>, testId: string) =>
  fixture.nativeElement.querySelector(`[data-testid="${testId}"]`) as HTMLElement | null;

const click = async (fixture: ComponentFixture<unknown>, testId: string) => {
  el(fixture, testId)!.click();
  await settle(fixture);
};

const type = async (fixture: ComponentFixture<unknown>, testId: string, value: string) => {
  const input = el(fixture, testId) as HTMLInputElement;
  input.value = value;
  input.dispatchEvent(new Event('input', { bubbles: true }));
  await settle(fixture);
};

afterEach(() => {
  vi.restoreAllMocks();
});

describe('PurchaseInvoiceHeaderDetailComponent', () => {
  it('opens read-only: the document on one side, the invoice as text on the other', async () => {
    const { fixture } = setup();
    await settle(fixture);

    expect(fixture.debugElement.query(By.directive(PurchaseInvoiceDocumentPanel))).not.toBeNull();
    expect(fixture.nativeElement.textContent).toContain('SI-LOADED');
    expect(el(fixture, 'supplier-invoice-number-input')).toBeNull();
    expect(el(fixture, 'modify-button')).not.toBeNull();
    expect(el(fixture, 'save-button')).toBeNull();
    expect(el(fixture, 'cancel-button')).toBeNull();
  });

  it('shows the page header: icon, title and subtitle', async () => {
    const { fixture } = setup();
    await settle(fixture);

    const header = el(fixture, 'page-header')!;
    expect(header.querySelector('h1 ng-icon')).not.toBeNull();
    expect(header.querySelector('h1')?.textContent).toContain('Purchase Invoice');
    expect(header.querySelector('p')?.textContent?.trim()).not.toBe('');
  });

  it('splits the screen with resizable panels: the document and the invoice', async () => {
    const { fixture } = setup();
    await settle(fixture);

    expect(fixture.nativeElement.querySelectorAll('[data-slot="resizable-panel"]')).toHaveLength(2);
    expect(fixture.nativeElement.querySelector('[data-slot="resizable-handle"]')).not.toBeNull();
  });

  it('keeps the timeline of the invoice', async () => {
    const { fixture } = setup();
    await settle(fixture);

    const timeline = fixture.debugElement.query(By.directive(PurchaseInvoiceHeaderTimeline));
    expect(timeline.nativeElement.querySelectorAll('[data-testid="timeline-entry"]')).toHaveLength(
      1,
    );
  });

  it.each(['SENT', 'ARCHIVED'])(
    'does not offer Modificar for an invoice in the %s category',
    async (code) => {
      const { fixture } = setup(
        invoice({
          state: { category: { code } },
        } as Partial<BusinessPartnerPortalPurchaseInvoiceHeader>),
      );
      await settle(fixture);

      expect(el(fixture, 'modify-button')).toBeNull();
    },
  );

  it('switches the whole invoice to edit with Modificar, and offers Guardar and Cancelar instead', async () => {
    const { fixture } = setup();
    await settle(fixture);

    await click(fixture, 'modify-button');

    expect(el(fixture, 'supplier-invoice-number-input')).not.toBeNull();
    expect(el(fixture, 'add-line')).not.toBeNull();
    expect(el(fixture, 'save-button')).not.toBeNull();
    expect(el(fixture, 'cancel-button')).not.toBeNull();
    expect(el(fixture, 'modify-button')).toBeNull();
  });

  it('discards the changes with Cancelar and shows the stored values again', async () => {
    const { fixture, apollo } = setup();
    await settle(fixture);
    await click(fixture, 'modify-button');
    await type(fixture, 'supplier-invoice-number-input', 'TYPED-BUT-NOT-SAVED');

    await click(fixture, 'cancel-button');

    expect(el(fixture, 'supplier-invoice-number-input')).toBeNull();
    expect(fixture.nativeElement.textContent).toContain('SI-LOADED');
    expect(fixture.nativeElement.textContent).not.toContain('TYPED-BUT-NOT-SAVED');
    expect(el(fixture, 'modify-button')).not.toBeNull();
    expect(apollo.mutate).not.toHaveBeenCalled();

    await click(fixture, 'modify-button');
    expect((el(fixture, 'supplier-invoice-number-input') as HTMLInputElement).value).toBe(
      'SI-LOADED',
    );
  });

  it('saves with Guardar and shows the invoice re-read from the server, with a success toast', async () => {
    const success = vi.spyOn(toast, 'success').mockReturnValue('toast-1');
    const stored = invoice({
      supplierInvoiceNumber: 'SI-AS-STORED',
      stateHistories: [
        ...invoice().stateHistories!,
        {
          id: 'sh-2',
          isAutomatic: false,
          createdAt: '2026-09-02T10:00:00.000Z',
          fromState: { id: 's-1', name: 'In review', color: 'amber' },
          toState: { id: 's-2', name: 'Extracted', color: 'green' },
        },
      ],
    } as Partial<BusinessPartnerPortalPurchaseInvoiceHeader>);
    const { fixture, apollo } = setup(
      invoice(),
      () => of({ data: { businessPartnerPortalSavePurchaseInvoiceHeader: { id: 'inv-1' } } }),
      stored,
    );
    await settle(fixture);
    await click(fixture, 'modify-button');
    await type(fixture, 'supplier-invoice-number-input', 'SI-TYPED');

    await click(fixture, 'save-button');
    // Two requests in a row (save, then re-read): let the second one finish.
    await vi.waitFor(() =>
      expect(apollo.query.mock.calls.map(([c]) => c)).toContainEqual(
        expect.objectContaining({ query: findByIdQuery }),
      ),
    );
    await settle(fixture);

    expect(apollo.mutate).toHaveBeenCalledTimes(1);
    const request = apollo.mutate.mock.calls[0][0] as unknown as {
      mutation: unknown;
      variables: { payload: Record<string, unknown> };
    };
    expect(request.mutation).toBe(savePurchaseInvoiceHeaderMutation);
    expect(request.variables.payload).toMatchObject({
      id: 'inv-1',
      supplierInvoiceNumber: 'SI-TYPED',
    });
    // The invoice is read again by id, bypassing the cache, with its history and trace.
    const reads = apollo.query.mock.calls
      .map(([call]) => call as unknown as { query: unknown; fetchPolicy?: string })
      .filter((call) => call.query === findByIdQuery);
    expect(reads).toHaveLength(1);
    expect(reads[0].fetchPolicy).toBe('network-only');
    expect(el(fixture, 'supplier-invoice-number-input')).toBeNull();
    expect(fixture.nativeElement.textContent).toContain('SI-AS-STORED');
    expect(fixture.nativeElement.textContent).not.toContain('SI-TYPED');
    expect(el(fixture, 'modify-button')).not.toBeNull();
    expect(success).toHaveBeenCalledTimes(1);
    const timeline = fixture.debugElement.query(By.directive(PurchaseInvoiceHeaderTimeline));
    expect(timeline.nativeElement.querySelectorAll('[data-testid="timeline-entry"]')).toHaveLength(
      2,
    );
  });

  it.each([
    ['fails', new Error('not found')],
    ['finds nothing', null],
  ])(
    'goes read-only with the saved invoice and a success toast when the re-read after a successful save %s',
    async (_case, reread) => {
      const success = vi.spyOn(toast, 'success').mockReturnValue('toast-1');
      const saved = invoice({ supplierInvoiceNumber: 'SI-SAVED' });
      const { fixture, apollo } = setup(
        invoice(),
        () => of({ data: { businessPartnerPortalSavePurchaseInvoiceHeader: saved } }),
        reread as Error,
      );
      await settle(fixture);
      await click(fixture, 'modify-button');
      await type(fixture, 'supplier-invoice-number-input', 'SI-TYPED');

      await click(fixture, 'save-button');
      await vi.waitFor(() =>
        expect(apollo.query.mock.calls.map(([c]) => c)).toContainEqual(
          expect.objectContaining({ query: findByIdQuery }),
        ),
      );
      await settle(fixture);

      expect(el(fixture, 'supplier-invoice-number-input')).toBeNull();
      expect(el(fixture, 'modify-button')).not.toBeNull();
      expect(fixture.nativeElement.textContent).toContain('SI-SAVED');
      expect(success).toHaveBeenCalledTimes(1);
    },
  );

  it('stays in edit, with what was typed, when the save fails', async () => {
    const success = vi.spyOn(toast, 'success').mockReturnValue('toast-1');
    const { fixture } = setup(invoice(), () => throwError(() => new Error('409')));
    await settle(fixture);
    await click(fixture, 'modify-button');
    await type(fixture, 'supplier-invoice-number-input', 'SI-TYPED');

    await click(fixture, 'save-button');

    expect(el(fixture, 'save-button')).not.toBeNull();
    expect((el(fixture, 'supplier-invoice-number-input') as HTMLInputElement).value).toBe(
      'SI-TYPED',
    );
    expect(success).not.toHaveBeenCalled();
    expect((el(fixture, 'save-button') as HTMLButtonElement).disabled).toBe(false);
  });

  it('does not send the save while a line has no description', async () => {
    const { fixture, apollo } = setup();
    await settle(fixture);
    await click(fixture, 'modify-button');
    await type(fixture, 'line-description', '');

    await click(fixture, 'save-button');

    expect(apollo.mutate).not.toHaveBeenCalled();
    expect(el(fixture, 'save-button')).not.toBeNull();
  });

  describe('Aprobar y reprocesar', () => {
    const inReview = (overrides: Partial<BusinessPartnerPortalPurchaseInvoiceHeader> = {}) =>
      invoice({
        state: { code: 'IN_REVIEW', name: 'In review', category: { code: 'REVIEW' } },
        stateHistories: [
          {
            id: 'sh-1',
            isAutomatic: true,
            createdAt: '2026-09-01T10:00:00.000Z',
            fromState: null,
            toState: { id: 's-received', code: 'RECEIVED', name: 'Received', color: 'gray' },
          },
          {
            id: 'sh-2',
            isAutomatic: true,
            createdAt: '2026-09-01T10:01:00.000Z',
            fromState: { id: 's-received', name: 'Received', color: 'gray' },
            toState: { id: 's-extracted', code: 'EXTRACTED', name: 'Extracted', color: 'blue' },
          },
          {
            id: 'sh-3',
            isAutomatic: true,
            createdAt: '2026-09-01T10:02:00.000Z',
            fromState: { id: 's-extracted', name: 'Extracted', color: 'blue' },
            toState: { id: 's-review', code: 'IN_REVIEW', name: 'In review', color: 'amber' },
          },
        ],
        ...overrides,
      } as unknown as Partial<BusinessPartnerPortalPurchaseInvoiceHeader>);

    const transitioned = (supplierInvoiceNumber: string) =>
      invoice({
        supplierInvoiceNumber,
        state: { code: 'SENT_TO_SAP' },
      } as unknown as Partial<BusinessPartnerPortalPurchaseInvoiceHeader>);

    it.each(['EXTRACTED', 'BLOCKED_WITHOUT_SUPPLIER', 'SENT_TO_SAP'])(
      'is not offered for an invoice in %s',
      async (code) => {
        const { fixture } = setup(
          inReview({ state: { code, category: { code: 'REVIEW' } } } as never),
        );
        await settle(fixture);

        expect(el(fixture, 'approve-reprocess-button')).toBeNull();
      },
    );

    it('is offered for an invoice in IN_REVIEW in read-only mode, and not while editing', async () => {
      const { fixture } = setup(inReview());
      await settle(fixture);

      expect(el(fixture, 'approve-reprocess-button')).not.toBeNull();
      expect(el(fixture, 'approve-reprocess-button')!.textContent).toContain(
        'Approve and reprocess',
      );

      await click(fixture, 'modify-button');

      expect(el(fixture, 'approve-reprocess-button')).toBeNull();
    });

    it('is not offered when the history holds no EXTRACTED state to go back to', async () => {
      const { fixture } = setup(inReview({ stateHistories: [] }));
      await settle(fixture);

      expect(el(fixture, 'approve-reprocess-button')).toBeNull();
    });

    it('transitions to the EXTRACTED id of the history, disables the button while it runs, then shows the re-read invoice and toasts', async () => {
      const success = vi.spyOn(toast, 'success').mockReturnValue('toast-1');
      const running = new Subject<unknown>();
      const { fixture, apollo } = setup(
        inReview(),
        () => running.asObservable(),
        transitioned('SI-AFTER-RUN'),
      );
      await settle(fixture);

      el(fixture, 'approve-reprocess-button')!.click();
      await settle(fixture);

      expect(apollo.mutate).toHaveBeenCalledTimes(1);
      const request = apollo.mutate.mock.calls[0][0] as unknown as {
        mutation: unknown;
        variables: { payload: unknown };
      };
      expect(request.mutation).toBe(transitionPurchaseInvoiceHeaderMutation);
      expect(request.variables.payload).toEqual({ id: 'inv-1', toStateId: 's-extracted' });
      expect((el(fixture, 'approve-reprocess-button') as HTMLButtonElement).disabled).toBe(true);
      expect(success).not.toHaveBeenCalled();

      running.next({
        data: { businessPartnerPortalTransitionPurchaseInvoiceHeader: { id: 'inv-1' } },
      });
      running.complete();
      await vi.waitFor(() =>
        expect(apollo.query.mock.calls.map(([c]) => c)).toContainEqual(
          expect.objectContaining({ query: findByIdQuery, fetchPolicy: 'network-only' }),
        ),
      );
      await settle(fixture);

      expect(fixture.nativeElement.textContent).toContain('SI-AFTER-RUN');
      // Re-read invoice is no longer in review: the action is gone.
      expect(el(fixture, 'approve-reprocess-button')).toBeNull();
      expect(success).toHaveBeenCalledTimes(1);
    });

    it('shows the invoice the operation returned when the re-read finds nothing', async () => {
      const success = vi.spyOn(toast, 'success').mockReturnValue('toast-1');
      const { fixture } = setup(
        inReview(),
        () =>
          of({
            data: {
              businessPartnerPortalTransitionPurchaseInvoiceHeader: transitioned('SI-RETURNED'),
            },
          }),
        null as never,
      );
      await settle(fixture);

      await click(fixture, 'approve-reprocess-button');
      await vi.waitFor(() => expect(success).toHaveBeenCalledTimes(1));
      await settle(fixture);

      expect(fixture.nativeElement.textContent).toContain('SI-RETURNED');
    });

    it('keeps the invoice, re-enables the button and does not toast when the transition fails', async () => {
      const success = vi.spyOn(toast, 'success').mockReturnValue('toast-1');
      const { fixture, apollo } = setup(inReview(), () => throwError(() => new Error('403')));
      await settle(fixture);

      await click(fixture, 'approve-reprocess-button');

      expect(apollo.mutate).toHaveBeenCalledTimes(1);
      expect(fixture.nativeElement.textContent).toContain('SI-LOADED');
      expect((el(fixture, 'approve-reprocess-button') as HTMLButtonElement).disabled).toBe(false);
      expect(success).not.toHaveBeenCalled();
      expect(
        apollo.query.mock.calls.some(([c]) => (c as { query: unknown }).query === findByIdQuery),
      ).toBe(false);
    });
  });

  describe('signed url of the document', () => {
    const NINE_MINUTES = 9 * 60 * 1000;
    const tick = async (fixture: ComponentFixture<unknown>, ms = 0) => {
      fixture.detectChanges();
      await vi.advanceTimersByTimeAsync(ms);
      fixture.detectChanges();
    };
    const documentReads = (apollo: ReturnType<typeof setup>['apollo']) =>
      apollo.query.mock.calls
        .map(([call]) => call as unknown as { variables?: { id?: string }; fetchPolicy?: string })
        .filter((call) => call.variables?.id === 'doc-1');

    afterEach(() => {
      vi.useRealTimers();
    });

    it('reads the document on load and never hands the panel the unsigned url of the header read', async () => {
      vi.useFakeTimers();
      const { fixture, apollo } = setup();
      await tick(fixture);
      const panel = () =>
        fixture.debugElement.query(By.directive(PurchaseInvoiceDocumentPanel)).componentInstance;

      expect(documentReads(apollo)).toHaveLength(1);
      expect(documentReads(apollo)[0].fetchPolicy).toBe('network-only');
      expect(panel().src()).toBe('https://files.test/doc.pdf?sig=renewed');
      expect(panel().src()).not.toBe('https://files.test/doc.pdf');
    });

    it('reads the document again after nine minutes', async () => {
      vi.useFakeTimers();
      const { fixture, apollo } = setup();
      await tick(fixture);

      await tick(fixture, NINE_MINUTES);

      expect(documentReads(apollo)).toHaveLength(2);
    });

    it('keeps renewing every nine minutes, each read signing a different url', async () => {
      vi.useFakeTimers();
      const { fixture, apollo } = setup();
      const others = apollo.query.getMockImplementation()!;
      let signatures = 0;
      apollo.query.mockImplementation((request) =>
        request.variables?.id === 'doc-1'
          ? of({
              data: {
                object: {
                  id: 'doc-1',
                  file: { url: `https://files.test/doc.pdf?sig=${++signatures}` },
                },
              },
            })
          : others(request),
      );
      await tick(fixture);

      await tick(fixture, NINE_MINUTES);
      await tick(fixture, NINE_MINUTES);

      expect(documentReads(apollo)).toHaveLength(3);
    });

    it('reads the document again when the panel reports a failed image, and shows the new url', async () => {
      const image = invoice({
        supplierDocument: {
          id: 'doc-1',
          documentNumber: 'SDOC-1',
          status: 'LINKED',
          file: { url: 'https://files.test/scan.png', mimetype: 'image/png' },
        },
      } as unknown as Partial<BusinessPartnerPortalPurchaseInvoiceHeader>);
      const { fixture, apollo } = setup(image);
      await settle(fixture);

      expect(documentReads(apollo)).toHaveLength(1);
      fixture.nativeElement.querySelector('img').dispatchEvent(new Event('error'));
      await settle(fixture);

      expect(documentReads(apollo)).toHaveLength(2);
      expect(fixture.nativeElement.querySelector('img').getAttribute('src')).toBe(
        'https://files.test/doc.pdf?sig=renewed',
      );
    });
  });
});
