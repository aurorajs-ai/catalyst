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
import { ScreenContextService } from '@aurora/modules/screen-context';
import { TranslocoService, TranslocoTestingModule } from '@jsverse/transloco';
import { toast } from '@spartan-ng/brain/sonner';
import {
  BusinessPartnerPortalPurchaseInvoiceHeaderIssuesEnum,
  type BusinessPartnerPortalLegalEntity,
  type BusinessPartnerPortalPaymentMethod,
  type BusinessPartnerPortalPurchaseInvoiceHeader,
  type FiscalPosition,
} from '@src/src/app/aurora.types';
import { Apollo } from 'apollo-angular';
import { of, Subject, throwError } from 'rxjs';
import scopeEn from '../../../../../../../../public/i18n/business-partner-portal/en.json';
import scopeEs from '../../../../../../../../public/i18n/business-partner-portal/es.json';
import rootEn from '../../../../../../../../public/i18n/en.json';
import {
  acceptReviewPurchaseInvoiceHeaderMutation,
  findByIdQuery,
  forceDuplicatePurchaseInvoiceHeaderMutation,
  previewPurchaseInvoiceHeaderQuery,
  releaseHoldPurchaseInvoiceHeaderMutation,
  reprocessPurchaseInvoiceHeaderMutation,
  savePurchaseInvoiceHeaderMutation,
} from '../data-access/purchase-invoice-header.graphql';
import { formatAmount } from '../data-access/purchase-invoice-review.derive';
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
    state: { nameI18n: { en: 'In review', es: 'En revisión' }, category: { code: 'REVIEW' } },
    customFieldValues: [],
    traces: [],
    stateHistories: [
      {
        id: 'sh-1',
        isAutomatic: true,
        createdAt: '2026-09-01T10:00:00.000Z',
        fromState: null,
        toState: { id: 's-1', nameI18n: { en: 'In review' }, color: 'amber' },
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
            ...rootEn,
            'business-partner-portal': scopeEn,
            Saved: { M: 'Saved' },
            Successfully: 'successfully',
          },
          es: {},
        },
        translocoConfig: { defaultLang: 'en', availableLangs: ['en', 'es'] },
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

  it('shows the page header: icon and title, and under it the toolbar with the invoice number, its state as a tag and the actions', async () => {
    const { fixture } = setup(
      invoice({
        state: {
          nameI18n: { en: 'In review', es: 'En revisión' },
          translatedLocales: ['en', 'es'],
          color: '#f59e0b',
          category: { code: 'REVIEW' },
        },
      } as Partial<BusinessPartnerPortalPurchaseInvoiceHeader>),
    );
    await settle(fixture);

    const header = el(fixture, 'page-header')!;
    const title = header.querySelector('h1')!;
    expect(title.querySelector('ng-icon')).not.toBeNull();
    expect(title.textContent).toContain('Purchase Invoice');
    const toolbar = title.nextElementSibling as HTMLElement;
    expect(toolbar).toBe(el(fixture, 'toolbar'));
    expect(toolbar.contains(el(fixture, 'invoice-identity'))).toBe(true);
    expect(toolbar.contains(el(fixture, 'modify-button'))).toBe(true);
    expect(header.textContent).not.toContain('Compare the document');
    expect(el(fixture, 'invoice-number')?.textContent?.trim()).toBe('PINV-2026-0001');
    const tag = el(fixture, 'invoice-state')!;
    expect(tag.textContent?.trim()).toBe('In review');
    expect(
      (tag.querySelector('[data-testid="state-dot"]') as HTMLElement).style.backgroundColor,
    ).toBe('rgb(245, 158, 11)');
  });

  it('shows the ERP status as a second tag, with its own color, next to the state', async () => {
    const { fixture } = setup(
      invoice({
        erpStatus: {
          nameI18n: { en: 'Posted', es: 'Contabilizada' },
          translatedLocales: ['en', 'es'],
          color: '#2563eb',
        },
      } as Partial<BusinessPartnerPortalPurchaseInvoiceHeader>),
    );
    await settle(fixture);

    const tag = el(fixture, 'invoice-erp-status')!;
    expect(tag.textContent?.trim()).toBe('Posted');
    expect(
      (tag.querySelector('[data-testid="state-dot"]') as HTMLElement).style.backgroundColor,
    ).toBe('rgb(37, 99, 235)');
    expect(el(fixture, 'invoice-state')?.textContent?.trim()).toBe('In review');
  });

  it('shows no ERP status tag while SAP has not reported', async () => {
    const { fixture } = setup(
      invoice({ erpStatus: null } as Partial<BusinessPartnerPortalPurchaseInvoiceHeader>),
    );
    await settle(fixture);

    expect(el(fixture, 'invoice-erp-status')).toBeNull();
  });

  it('shows the state name in the active language of the panel', async () => {
    const { fixture } = setup();
    TestBed.inject(TranslocoService).setActiveLang('es');
    await settle(fixture);

    expect(el(fixture, 'invoice-state')?.textContent?.trim()).toBe('En revisión');
  });

  it('keeps the invoice number and its state while editing', async () => {
    const { fixture } = setup();
    await settle(fixture);
    await click(fixture, 'modify-button');

    expect(el(fixture, 'invoice-number')?.textContent?.trim()).toBe('PINV-2026-0001');
    expect(el(fixture, 'invoice-state')?.textContent?.trim()).toBe('In review');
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

  it.each(['ENTRY', 'WAITING', 'READY_TO_SEND', 'SENT', 'ARCHIVED'])(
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

  it.each(['REVIEW', 'ERROR'])(
    'offers Modificar for an invoice in the %s category',
    async (code) => {
      const { fixture } = setup(
        invoice({
          state: { category: { code } },
        } as Partial<BusinessPartnerPortalPurchaseInvoiceHeader>),
      );
      await settle(fixture);

      expect(el(fixture, 'modify-button')).not.toBeNull();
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

  describe('issues of the invoice', () => {
    const withIssues = (issues: string[]) =>
      invoice({ issues } as unknown as Partial<BusinessPartnerPortalPurchaseInvoiceHeader>);

    it('shows every issue with its translated label, in read-only mode and while editing', async () => {
      const { fixture } = setup(withIssues(['WITHOUT_SUPPLIER', 'TAX_ERROR']));
      await settle(fixture);

      const labels = () =>
        Array.from(
          fixture.nativeElement.querySelectorAll(
            '[data-testid="issue"]',
          ) as NodeListOf<HTMLElement>,
        ).map((issue) => issue.textContent?.trim());
      expect(labels()).toEqual(['Without Supplier', 'Tax Error']);

      await click(fixture, 'modify-button');

      expect(labels()).toEqual(['Without Supplier', 'Tax Error']);
    });

    it('paints every issue as a warning, with a warning icon, so it stands out', async () => {
      const { fixture } = setup(withIssues(['SEVERAL_SUPPLIERS']));
      await settle(fixture);

      const issue = el(fixture, 'issue')!;
      expect(issue.classList).toContain('bg-warning/10');
      expect(issue.classList).toContain('text-warning');
      expect(issue.classList).not.toContain('bg-primary');
      expect(issue.classList).not.toContain('text-primary-foreground');
      expect(issue.querySelector('ng-icon[name="lucideTriangleAlert"]')).not.toBeNull();
    });

    it('shows no issues block for an invoice without issues', async () => {
      const { fixture } = setup(withIssues([]));
      await settle(fixture);

      expect(el(fixture, 'issues')).toBeNull();
    });

    it('translates every issue code into both languages, the Spanish one not left in English', () => {
      const english = scopeEn['purchase-invoice-header'] as Record<string, string>;
      const spanish = scopeEs['purchase-invoice-header'] as Record<string, string>;

      for (const code of Object.values(BusinessPartnerPortalPurchaseInvoiceHeaderIssuesEnum)) {
        expect(english[`Issues.${code}`], `en ${code}`).toBeTruthy();
        expect(spanish[`Issues.${code}`], `es ${code}`).toBeTruthy();
        expect(spanish[`Issues.${code}`], `es ${code} is English`).not.toBe(
          english[`Issues.${code}`],
        );
      }
    });
  });

  describe('flow actions', () => {
    const FLOW_BUTTONS = [
      'reprocess-button',
      'accept-duplicate-button',
      'accept-review-button',
      'release-hold-button',
    ];

    const inState = (
      code: string,
      issues: string[] = [],
      overrides: Partial<BusinessPartnerPortalPurchaseInvoiceHeader> = {},
    ) =>
      invoice({
        state: { code, nameI18n: { en: code }, category: { code: 'REVIEW' } },
        issues,
        ...overrides,
      } as unknown as Partial<BusinessPartnerPortalPurchaseInvoiceHeader>);

    const offered = (fixture: ComponentFixture<unknown>) =>
      FLOW_BUTTONS.filter((testId) => el(fixture, testId) !== null);

    it.each([
      ['IN_REVIEW', ['EXTENDING_FAILED'], ['reprocess-button']],
      ['IN_REVIEW', ['DUPLICATED'], ['reprocess-button', 'accept-duplicate-button']],
      ['ERROR', ['TIMEOUT'], ['reprocess-button']],
      ['BLOCKED', ['HELD'], ['release-hold-button']],
      ['EXTRACTED', [], []],
      ['PROCESSING', [], []],
      ['APPROVED', [], []],
      ['SENT', ['ARCHIVE_FAILED'], []],
    ])('in %s holding %j offers %j', async (code, issues, expected) => {
      const { fixture } = setup(inState(code as string, issues as string[]));
      await settle(fixture);

      expect(offered(fixture)).toEqual(expected);
    });

    it('offers no flow action while editing', async () => {
      const { fixture } = setup(inState('IN_REVIEW', ['DUPLICATED']));
      await settle(fixture);

      await click(fixture, 'modify-button');

      expect(offered(fixture)).toEqual([]);
    });

    const dialogButton = (label: string) =>
      Array.from(
        document.querySelectorAll<HTMLButtonElement>('hlm-alert-dialog-content button'),
      ).find((node) => (node.textContent ?? '').trim() === label);

    /** Reprocess asks first: this answers the confirmation. */
    const confirmReprocess = async (fixture: ComponentFixture<unknown>) => {
      dialogButton('Reprocess')!.click();
      await settle(fixture);
    };

    afterEach(() => {
      document.body.innerHTML = '';
    });

    it('asks for confirmation before reprocessing and runs nothing until it is confirmed', async () => {
      const { fixture, apollo } = setup(inState('IN_REVIEW', ['DUPLICATED']));
      await settle(fixture);

      await click(fixture, 'reprocess-button');

      const content = document.querySelector('hlm-alert-dialog-content');
      expect(content?.textContent).toContain('PINV-2026-0001');
      expect(apollo.mutate).not.toHaveBeenCalled();
    });

    it('runs nothing when the reprocess confirmation is cancelled', async () => {
      const { fixture, apollo } = setup(inState('ERROR', ['TIMEOUT']));
      await settle(fixture);
      await click(fixture, 'reprocess-button');

      dialogButton('Cancel')!.click();
      await settle(fixture);

      expect(apollo.mutate).not.toHaveBeenCalled();
    });

    it.each([
      ['accept-duplicate-button', 'IN_REVIEW', ['DUPLICATED']],
      ['release-hold-button', 'BLOCKED', ['HELD']],
    ])('%s runs without a confirmation', async (testId, code, issues) => {
      const { fixture, apollo } = setup(inState(code as string, issues as string[]));
      await settle(fixture);

      await click(fixture, testId as string);

      expect(document.querySelector('hlm-alert-dialog-content')).toBeNull();
      expect(apollo.mutate).toHaveBeenCalledTimes(1);
    });

    it('labels the buttons Reprocess, Accept duplicate and Release hold', async () => {
      const review = setup(inState('IN_REVIEW', ['DUPLICATED']));
      await settle(review.fixture);
      expect(el(review.fixture, 'reprocess-button')!.textContent).toContain('Reprocess');
      expect(el(review.fixture, 'accept-duplicate-button')!.textContent).toContain(
        'Accept duplicate',
      );

      TestBed.resetTestingModule();
      const blocked = setup(inState('BLOCKED', ['HELD']));
      await settle(blocked.fixture);
      expect(el(blocked.fixture, 'release-hold-button')!.textContent).toContain('Release hold');
    });

    it.each([
      [
        'reprocess-button',
        reprocessPurchaseInvoiceHeaderMutation,
        'businessPartnerPortalReprocessPurchaseInvoiceHeader',
        'IN_REVIEW',
        [],
      ],
      [
        'accept-duplicate-button',
        forceDuplicatePurchaseInvoiceHeaderMutation,
        'businessPartnerPortalForceDuplicatePurchaseInvoiceHeader',
        'IN_REVIEW',
        ['DUPLICATED'],
      ],
      [
        'release-hold-button',
        releaseHoldPurchaseInvoiceHeaderMutation,
        'businessPartnerPortalReleaseHoldPurchaseInvoiceHeader',
        'BLOCKED',
        ['HELD'],
      ],
    ])(
      '%s sends only the invoice id, disables every action while it runs, then shows the re-read invoice and toasts',
      async (testId, mutation, field, code, issues) => {
        const success = vi.spyOn(toast, 'success').mockReturnValue('toast-1');
        const running = new Subject<unknown>();
        const { fixture, apollo } = setup(
          inState(code as string, issues as string[]),
          () => running.asObservable(),
          inState('EXTRACTED', [], { supplierInvoiceNumber: 'SI-AFTER-RUN' }),
        );
        await settle(fixture);

        el(fixture, testId as string)!.click();
        await settle(fixture);
        if (testId === 'reprocess-button') await confirmReprocess(fixture);

        expect(apollo.mutate).toHaveBeenCalledTimes(1);
        const request = apollo.mutate.mock.calls[0][0] as unknown as {
          mutation: unknown;
          variables: { payload: unknown };
        };
        expect(request.mutation).toBe(mutation);
        expect(request.variables.payload).toEqual({ id: 'inv-1' });
        for (const button of [...FLOW_BUTTONS, 'modify-button']) {
          const element = el(fixture, button) as HTMLButtonElement | null;
          if (element) expect(element.disabled, button).toBe(true);
        }
        expect(success).not.toHaveBeenCalled();

        running.next({ data: { [field as string]: { id: 'inv-1' } } });
        running.complete();
        await vi.waitFor(() => expect(success).toHaveBeenCalledTimes(1));
        await settle(fixture);

        expect(
          apollo.query.mock.calls.some(
            ([c]) =>
              (c as { query: unknown; fetchPolicy?: string }).query === findByIdQuery &&
              (c as { fetchPolicy?: string }).fetchPolicy === 'network-only',
          ),
        ).toBe(true);
        expect(fixture.nativeElement.textContent).toContain('SI-AFTER-RUN');
        // The re-read invoice is in EXTRACTED: no action is left.
        expect(offered(fixture)).toEqual([]);
      },
    );

    describe('accept review', () => {
      const FIELDS = ['supplierInvoiceNumber', 'invoiceDate', 'totalAmount'];
      const doubtful = () =>
        inState('IN_REVIEW', ['DOUBTFUL_DOCUMENT'], {
          businessPartnerId: 'bp-1',
          supplierInvoiceNumber: 'SI-DOUBT-77',
          invoiceDate: '2026-09-01T00:00:00.000Z',
          totalAmount: 1234.5,
        } as unknown as Partial<BusinessPartnerPortalPurchaseInvoiceHeader>);

      const acceptButton = () => dialogButton('Accept review') as HTMLButtonElement;
      const checkbox = (field: string) =>
        document.querySelector<HTMLElement>(
          `hlm-checkbox[data-field="${field}"] [role="checkbox"]`,
        )!;
      const check = async (fixture: ComponentFixture<unknown>, fields: string[]) => {
        for (const field of fields) checkbox(field).click();
        await settle(fixture);
      };

      it('offers the button to an invoice in review with a doubtful document and a supplier', async () => {
        const { fixture } = setup(doubtful());
        await settle(fixture);

        expect(offered(fixture)).toEqual(['reprocess-button', 'accept-review-button']);
        expect(el(fixture, 'accept-review-button')!.textContent).toContain('Accept review');
      });

      it('opens a dialog without running anything and shows the current value of the three key fields', async () => {
        const { fixture, apollo } = setup(doubtful());
        await settle(fixture);

        await click(fixture, 'accept-review-button');

        const content = document.querySelector('hlm-alert-dialog-content')!;
        expect(content.textContent).toContain('SI-DOUBT-77');
        expect(content.textContent).toContain('01-09-2026');
        expect(content.textContent).toContain(formatAmount(1234.5));
        expect(FIELDS.every((field) => checkbox(field) !== null)).toBe(true);
        expect(apollo.mutate).not.toHaveBeenCalled();
      });

      it('keeps Accept disabled until the three fields are confirmed one by one', async () => {
        const { fixture } = setup(doubtful());
        await settle(fixture);
        await click(fixture, 'accept-review-button');

        expect(acceptButton().disabled).toBe(true);
        await check(fixture, ['supplierInvoiceNumber']);
        expect(acceptButton().disabled).toBe(true);
        await check(fixture, ['invoiceDate']);
        expect(acceptButton().disabled).toBe(true);
        await check(fixture, ['totalAmount']);
        expect(acceptButton().disabled).toBe(false);
        // Unchecking one disables it again.
        await check(fixture, ['invoiceDate']);
        expect(acceptButton().disabled).toBe(true);
      });

      it('runs the operation with only the invoice id, re-reads the invoice and toasts', async () => {
        const success = vi.spyOn(toast, 'success').mockReturnValue('toast-1');
        const { fixture, apollo } = setup(
          doubtful(),
          () =>
            of({
              data: { businessPartnerPortalAcceptReviewPurchaseInvoiceHeader: { id: 'inv-1' } },
            }),
          inState('EXTRACTED', [], { supplierInvoiceNumber: 'SI-AFTER-ACCEPT' }),
        );
        await settle(fixture);
        await click(fixture, 'accept-review-button');
        await check(fixture, FIELDS);

        acceptButton().click();
        await vi.waitFor(() => expect(success).toHaveBeenCalledTimes(1));
        await settle(fixture);

        expect(apollo.mutate).toHaveBeenCalledTimes(1);
        const request = apollo.mutate.mock.calls[0][0] as unknown as {
          mutation: unknown;
          variables: { payload: unknown };
        };
        expect(request.mutation).toBe(acceptReviewPurchaseInvoiceHeaderMutation);
        expect(request.variables.payload).toEqual({ id: 'inv-1' });
        expect(fixture.nativeElement.textContent).toContain('SI-AFTER-ACCEPT');
        expect(offered(fixture)).toEqual([]);
      });

      it('runs nothing when the dialog is cancelled', async () => {
        const { fixture, apollo } = setup(doubtful());
        await settle(fixture);
        await click(fixture, 'accept-review-button');
        await check(fixture, FIELDS);

        dialogButton('Cancel')!.click();
        await settle(fixture);

        expect(apollo.mutate).not.toHaveBeenCalled();
      });

      it('empties the confirmations when the dialog is opened again', async () => {
        const { fixture } = setup(doubtful());
        await settle(fixture);
        await click(fixture, 'accept-review-button');
        await check(fixture, FIELDS);
        dialogButton('Cancel')!.click();
        await settle(fixture);

        await click(fixture, 'accept-review-button');

        expect(acceptButton().disabled).toBe(true);
        expect(checkbox('totalAmount').getAttribute('aria-checked')).not.toBe('true');
      });

      it('has the labels, the dialog texts and the refusal in English and Spanish', () => {
        for (const key of [
          'AcceptReview',
          'AcceptReviewSuccess',
          'AcceptReviewConfirmTitle',
          'AcceptReviewConfirmDescription',
        ]) {
          const english = (scopeEn as any)['purchase-invoice-header'][key];
          const spanish = (scopeEs as any)['purchase-invoice-header'][key];
          expect(english, `en ${key}`).toBeTruthy();
          expect(spanish, `es ${key}`).toBeTruthy();
          expect(spanish, `es ${key} is English`).not.toBe(english);
        }
        expect((scopeEn as any).error.purchaseInvoiceReviewNotAcceptable).toBeTruthy();
        expect((scopeEs as any).error.purchaseInvoiceReviewNotAcceptable).toBeTruthy();
      });
    });

    it('shows the invoice the operation returned when the re-read finds nothing', async () => {
      const success = vi.spyOn(toast, 'success').mockReturnValue('toast-1');
      const returned = inState('EXTRACTED', [], { supplierInvoiceNumber: 'SI-RETURNED' });
      const { fixture } = setup(
        inState('IN_REVIEW'),
        () => of({ data: { businessPartnerPortalReprocessPurchaseInvoiceHeader: returned } }),
        null as never,
      );
      await settle(fixture);

      await click(fixture, 'reprocess-button');
      await confirmReprocess(fixture);
      await vi.waitFor(() => expect(success).toHaveBeenCalledTimes(1));
      await settle(fixture);

      expect(fixture.nativeElement.textContent).toContain('SI-RETURNED');
    });

    it('keeps the invoice, re-enables the buttons and does not toast nor re-read when the action is refused', async () => {
      const success = vi.spyOn(toast, 'success').mockReturnValue('toast-1');
      const { fixture, apollo } = setup(inState('IN_REVIEW', ['DUPLICATED']), () =>
        throwError(() => new Error('403')),
      );
      await settle(fixture);

      await click(fixture, 'reprocess-button');
      await confirmReprocess(fixture);

      expect(apollo.mutate).toHaveBeenCalledTimes(1);
      expect(fixture.nativeElement.textContent).toContain('SI-LOADED');
      expect(offered(fixture)).toEqual(['reprocess-button', 'accept-duplicate-button']);
      for (const button of ['reprocess-button', 'accept-duplicate-button', 'modify-button']) {
        expect((el(fixture, button) as HTMLButtonElement).disabled, button).toBe(false);
      }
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

  describe('screen context', () => {
    it('publishes the five sections of what the screen shows and withdraws them with the screen', async () => {
      const doubtful = invoice({
        issues: ['DOUBTFUL_DOCUMENT'],
        state: {
          code: 'IN_REVIEW',
          nameI18n: { en: 'In review', es: 'En revisión' },
          category: { code: 'REVIEW' },
        },
      } as unknown as Partial<BusinessPartnerPortalPurchaseInvoiceHeader>);
      const { fixture } = setup(doubtful);
      await settle(fixture);
      const context = TestBed.inject(ScreenContextService);

      const snapshot = context.snapshot();

      expect(snapshot?.screenId).toBe('business-partner-portal.purchase-invoice-header');
      expect(snapshot?.status).toEqual({ label: 'In review' });
      expect(snapshot?.issues).toEqual(['Doubtful Document']);
      // Without a supplier Accept review is hidden and the context says why; Reprocess is shown.
      expect(snapshot?.actions?.find(({ label }) => label === 'Accept review')).toEqual({
        label: 'Accept review',
        available: false,
        missingConditions: ['The invoice has a supplier assigned'],
      });
      expect(snapshot?.actions?.find(({ label }) => label === 'Reprocess')?.available).toBe(true);
      expect(snapshot?.facts).toContainEqual({
        label: 'Supplier Invoice Number',
        value: 'SI-LOADED',
      });
      expect(snapshot?.rows?.map(({ label, count }) => [label, count])).toEqual([
        ['Lines', 1],
        ['Tax breakdown and totals', 0],
      ]);

      fixture.destroy();

      expect(context.snapshot()).toBeNull();
    });
  });
});
