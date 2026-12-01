import '@angular/compiler';
import { signal } from '@angular/core';
import { TestBed } from '@angular/core/testing';
import { ActivatedRoute, convertToParamMap } from '@angular/router';
import { CurrentAccountService, CustomFieldCatalogService } from '@aurora';
import {
  DataTableLayoutStore,
  DataTableViewsStore,
  NoDataTableViewsStore,
  SessionStorageDataTableLayoutStore,
} from '@aurora/components';
import { TranslocoTestingModule } from '@jsverse/transloco';
import { toast } from '@spartan-ng/brain/sonner';
import { Apollo } from 'apollo-angular';
import { of, Subject } from 'rxjs';
import scopeEn from '../../../../../../../../public/i18n/business-partner-portal/en.json';
import rootEn from '../../../../../../../../public/i18n/en.json';
import { reprocessPurchaseInvoiceHeaderMutation } from '../data-access/purchase-invoice-header.graphql';
import PurchaseInvoiceHeaderListComponent from './purchase-invoice-header-list.component';

// jsdom has no ResizeObserver / IntersectionObserver / scrollIntoView, which the table and overlays use.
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

const row = (id: string, stateCode: string, issues: string[] = []) => ({
  id,
  invoiceNumber: `PINV-${id}`,
  state: { code: stateCode, nameI18n: { en: stateCode } },
  issues,
});

function setupWithRows(rows: ReturnType<typeof row>[]) {
  const apollo = {
    query: vi.fn(() => of({ data: { objects: [], pagination: { total: 0, count: 0, rows: [] } } })),
    mutate: vi.fn(() =>
      of({ data: { businessPartnerPortalReprocessPurchaseInvoiceHeader: { id: 'x' } } }),
    ),
  };
  TestBed.configureTestingModule({
    imports: [
      TranslocoTestingModule.forRoot({
        langs: { en: { ...rootEn, 'business-partner-portal': scopeEn } },
        translocoConfig: { defaultLang: 'en', availableLangs: ['en'] },
      }),
    ],
    providers: [
      { provide: DataTableLayoutStore, useClass: SessionStorageDataTableLayoutStore },
      { provide: DataTableViewsStore, useClass: NoDataTableViewsStore },
      {
        // the views manager reads the session account to gate sharing and editing
        provide: CurrentAccountService,
        useValue: { tenants: signal([]), accountId: signal(null), hasPermission: () => false },
      },
      { provide: Apollo, useValue: apollo },
      { provide: CustomFieldCatalogService, useValue: { fetch: () => of({ groups: [] }) } },
      {
        provide: ActivatedRoute,
        useValue: {
          queryParamMap: of(convertToParamMap({})),
          snapshot: {
            queryParamMap: convertToParamMap({}),
            data: {
              pagination: {
                pagination: { total: rows.length, count: rows.length, rows },
                workingState: {
                  state: { search: '', sort: null, page: 0, size: 25, filter: null },
                  issues: [],
                  filter: 'none',
                  skipFetch: false,
                },
              },
            },
          },
        },
      },
    ],
  });
  const fixture = TestBed.createComponent(PurchaseInvoiceHeaderListComponent);

  return { fixture, apollo };
}

const settle = async (fixture: { detectChanges(): void; whenStable(): Promise<unknown> }) => {
  fixture.detectChanges();
  await fixture.whenStable();
  fixture.detectChanges();
};

const menuItems = () =>
  Array.from(document.querySelectorAll<HTMLElement>('[hlmDropdownMenuItem]')).map((node) =>
    (node.textContent ?? '').trim(),
  );

/** Opens the actions menu of the n-th body row. */
const openMenu = async (
  fixture: { detectChanges(): void; whenStable(): Promise<unknown> },
  n = 0,
) => {
  const rows = (
    fixture as unknown as { nativeElement: HTMLElement }
  ).nativeElement.querySelectorAll('tbody tr');
  rows[n].querySelector<HTMLButtonElement>('button[aria-haspopup], button')!.click();
  await settle(fixture);
};

const clickMenuItem = async (
  fixture: { detectChanges(): void; whenStable(): Promise<unknown> },
  label: string,
) => {
  const item = Array.from(document.querySelectorAll<HTMLElement>('[hlmDropdownMenuItem]')).find(
    (node) => (node.textContent ?? '').trim() === label,
  )!;
  item.click();
  await settle(fixture);
};

const dialogButton = (label: string) =>
  Array.from(document.querySelectorAll<HTMLButtonElement>('hlm-alert-dialog-content button')).find(
    (node) => (node.textContent ?? '').trim() === label,
  );

describe('PurchaseInvoiceHeaderListComponent', () => {
  afterEach(() => {
    TestBed.resetTestingModule();
    document.body.innerHTML = '';
  });

  describe('reprocess action', () => {
    it.each([
      ['IN_REVIEW', [], true],
      ['IN_REVIEW', ['DUPLICATED'], true],
      ['ERROR', [], true],
      ['EXTRACTED', [], false],
      ['BLOCKED', ['HELD'], false],
      ['SENT', [], false],
    ])('in %s holding %j the row menu offers Reprocess: %s', async (code, issues, offered) => {
      const { fixture } = setupWithRows([row('1', code as string, issues as string[])]);
      await settle(fixture);

      await openMenu(fixture);

      expect(menuItems()).toContain('Edit');
      expect(menuItems().includes('Reprocess')).toBe(offered);
    });

    it('opens a confirmation naming the invoice and calls nothing until it is confirmed', async () => {
      const { fixture, apollo } = setupWithRows([row('1', 'IN_REVIEW')]);
      await settle(fixture);
      await openMenu(fixture);

      await clickMenuItem(fixture, 'Reprocess');

      const content = document.querySelector('hlm-alert-dialog-content');
      expect(content?.textContent).toContain('PINV-1');
      expect(apollo.mutate).not.toHaveBeenCalled();
    });

    it('calls nothing when the confirmation is cancelled', async () => {
      const { fixture, apollo } = setupWithRows([row('1', 'IN_REVIEW')]);
      await settle(fixture);
      await openMenu(fixture);
      await clickMenuItem(fixture, 'Reprocess');

      dialogButton('Cancel')!.click();
      await settle(fixture);

      expect(apollo.mutate).not.toHaveBeenCalled();
    });

    it('keeps a second invoice chosen while the first reprocess is in flight', async () => {
      const success = vi.spyOn(toast, 'success').mockReturnValue('toast-1');
      const running = new Subject<unknown>();
      const { fixture, apollo } = setupWithRows([row('1', 'ERROR'), row('2', 'ERROR')]);
      apollo.mutate.mockReturnValue(running as never);
      await settle(fixture);
      await openMenu(fixture, 0);
      await clickMenuItem(fixture, 'Reprocess');
      dialogButton('Reprocess')!.click();
      await settle(fixture);
      const list = fixture.componentInstance as unknown as {
        onReprocess(invoice: unknown): void;
        purchaseInvoiceHeaderToReprocess(): { id: string } | null;
      };
      const second = row('2', 'ERROR');

      list.onReprocess(second);
      running.next({ data: { businessPartnerPortalReprocessPurchaseInvoiceHeader: { id: '1' } } });
      running.complete();
      await vi.waitFor(() => expect(success).toHaveBeenCalledTimes(1));
      // the in-flight reprocess ends after the list reload: let that settle before asserting
      await new Promise((resolve) => setTimeout(resolve, 50));
      await settle(fixture);

      expect(list.purchaseInvoiceHeaderToReprocess()).toBe(second);
    });

    it('reprocesses once with the invoice id, toasts and reloads the list on confirm', async () => {
      const success = vi.spyOn(toast, 'success').mockReturnValue('toast-1');
      const { fixture, apollo } = setupWithRows([row('1', 'ERROR')]);
      await settle(fixture);
      const queriesBefore = apollo.query.mock.calls.length;
      await openMenu(fixture);
      await clickMenuItem(fixture, 'Reprocess');

      dialogButton('Reprocess')!.click();
      await settle(fixture);

      await vi.waitFor(() => expect(success).toHaveBeenCalledTimes(1));
      expect(success).toHaveBeenCalledWith(scopeEn['purchase-invoice-header'].ReprocessSuccess);
      expect(apollo.mutate).toHaveBeenCalledTimes(1);
      const request = apollo.mutate.mock.calls[0] as unknown as [
        { mutation: unknown; variables: { payload: unknown } },
      ];
      expect(request[0].mutation).toBe(reprocessPurchaseInvoiceHeaderMutation);
      expect(request[0].variables.payload).toEqual({ id: '1' });
      await vi.waitFor(() => expect(apollo.query.mock.calls.length).toBeGreaterThan(queriesBefore));
    });
  });

  it('offers no "New" action: invoices are created by the extraction, never by hand', async () => {
    TestBed.configureTestingModule({
      imports: [
        TranslocoTestingModule.forRoot({
          langs: { en: { ...rootEn, 'business-partner-portal': scopeEn } },
          translocoConfig: { defaultLang: 'en', availableLangs: ['en'] },
        }),
      ],
      providers: [
        { provide: DataTableLayoutStore, useClass: SessionStorageDataTableLayoutStore },
        { provide: DataTableViewsStore, useClass: NoDataTableViewsStore },
        {
          // the views manager reads the session account to gate sharing and editing
          provide: CurrentAccountService,
          useValue: { tenants: signal([]), accountId: signal(null), hasPermission: () => false },
        },
        {
          provide: Apollo,
          useValue: { query: () => of({ data: { objects: [] } }), mutate: () => of({ data: {} }) },
        },
        { provide: CustomFieldCatalogService, useValue: { fetch: () => of({ groups: [] }) } },
        {
          provide: ActivatedRoute,
          useValue: {
            snapshot: { data: {}, queryParamMap: convertToParamMap({}) },
            queryParamMap: of(convertToParamMap({})),
          },
        },
      ],
    });

    const fixture = TestBed.createComponent(PurchaseInvoiceHeaderListComponent);
    fixture.detectChanges();
    await fixture.whenStable();

    const element = fixture.nativeElement as HTMLElement;
    const actions = Array.from(element.querySelectorAll('button, a')).map(
      (node) => `${node.textContent ?? ''} ${node.getAttribute('href') ?? ''}`,
    );

    // The list rendered (its title is there), so an empty toolbar is not a failed render.
    expect(element.querySelector('h1')?.textContent).toContain(
      scopeEn['purchase-invoice-header'].Title,
    );
    expect(actions.some((action) => /\bnew\b/i.test(action))).toBe(false);
    expect('onNew' in fixture.componentInstance).toBe(false);
  });
});
