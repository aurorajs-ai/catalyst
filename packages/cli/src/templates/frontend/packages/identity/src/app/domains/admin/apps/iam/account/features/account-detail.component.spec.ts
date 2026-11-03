/**
 * T-2 acceptance criterion #2: the loaded account must reach the rendered form, not just the
 * shell's internal signal. `AccountFormComponent`'s own template is stubbed out (shallow render)
 * so this stays a unit test of the `[initial]="shell.initial()"` binding rather than a re-test of
 * `account-form.component.spec.ts` — it still goes through a REAL `detectChanges()` on
 * `AccountDetailComponent`, so it fails if that binding is ever removed from the template.
 */
import '@angular/compiler';
import { ComponentFixture, TestBed } from '@angular/core/testing';
import { By } from '@angular/platform-browser';
import { ActivatedRoute } from '@angular/router';
import { BreadcrumbService, CurrentAccountService, DEFAULT_PAGE_SIZE } from '@aurora';
import { TranslocoTestingModule } from '@jsverse/transloco';
import { type IamAccount, type IamTenant } from '@src/src/app/aurora.types';
import { Apollo } from 'apollo-angular';
import { of } from 'rxjs';
import { type AccountResolverData } from '../data-access/account.resolvers';
import AccountDetailComponent from './account-detail.component';
import { AccountFormComponent } from './account-form.component';

const ACCOUNT: IamAccount = { id: '1', username: 'jdoe' } as unknown as IamAccount;

const query = vi.fn();

function setup(routeData: { mode: 'new' | 'edit'; item?: AccountResolverData | null }) {
  TestBed.overrideComponent(AccountFormComponent, {
    set: { template: '<span data-testid="stub-form"></span>' },
  });
  TestBed.configureTestingModule({
    imports: [
      AccountDetailComponent,
      TranslocoTestingModule.forRoot({
        langs: { en: {}, es: {} },
        translocoConfig: { defaultLang: 'en' },
      }),
    ],
    providers: [
      // The real form injects it to gate the reset action; the stubbed template never reads it.
      { provide: CurrentAccountService, useValue: { hasPermission: () => false } },
      {
        provide: Apollo,
        useValue: { query },
      },
      {
        provide: ActivatedRoute,
        useValue: { snapshot: { data: { mode: routeData.mode, item: routeData.item } } },
      },
    ],
  });

  const fixture: ComponentFixture<AccountDetailComponent> =
    TestBed.createComponent(AccountDetailComponent);
  fixture.detectChanges();
  const formDebugEl = fixture.debugElement.query(By.directive(AccountFormComponent));
  return {
    fixture,
    formComponent: formDebugEl.componentInstance as AccountFormComponent,
  };
}

beforeEach(() => {
  query.mockReset();
  query.mockReturnValue(
    of({ data: { iamCheckUniqueEmailAccount: true, iamCheckUniqueUsernameAccount: true } }),
  );
});

describe('AccountDetailComponent — resolved item reaches the child form (T-2)', () => {
  it("passes the loaded account all the way to `au-account-form`'s `initial` input", () => {
    const { formComponent } = setup({
      mode: 'edit',
      item: {
        item: ACCOUNT,
        tenantOptions: [],
        roleOptions: [],
        tagOptions: [],
        clientOptions: [],
        langOptions: [],
      },
    });

    expect(formComponent.initial()).toEqual(ACCOUNT);
  });

  it('does not force an account onto the child form in "new" mode', () => {
    const { formComponent } = setup({ mode: 'new' });

    expect(formComponent.initial()).toBeNull();
  });
});

describe('AccountDetailComponent — managed record lock (T-201 AC #5)', () => {
  it('hides the Save button and shows the managed notice for a record with a non-null managedBy', () => {
    const { fixture, formComponent } = setup({
      mode: 'edit',
      item: {
        item: { ...ACCOUNT, managedBy: 'business-partner-portal' } as IamAccount,
        tenantOptions: [],
        roleOptions: [],
        tagOptions: [],
        clientOptions: [],
        langOptions: [],
      },
    });

    const saveButton = fixture.debugElement.query(By.css('button[type="submit"]'));
    const notice = fixture.debugElement.query(By.css('[hlmAlert]'));
    const title = fixture.debugElement.query(By.css('h1'));
    const cancelButton = fixture.debugElement.query(By.css('button:not([type="submit"])'));
    const breadcrumb = TestBed.inject(BreadcrumbService);
    expect(saveButton).toBeNull();
    expect(notice).not.toBeNull();
    expect(title.nativeElement.textContent).toContain('View');
    expect(title.nativeElement.textContent).not.toContain('Edit');
    // `[locked]` on the child form is how the managed lock actually reaches the fields.
    expect(formComponent.locked()).toBe(true);
    expect(cancelButton.nativeElement.textContent).toContain('Back');
    expect(cancelButton.nativeElement.textContent).not.toContain('Cancel');
    // The breadcrumb is built once in the constructor from `isManaged()` (T-201 fix):
    // it must read "View" for a managed record, not "Edit".
    expect(breadcrumb.items()[1].translation).toBe('View');
  });

  it('keeps the Save button and shows no notice for a record with managedBy = null', () => {
    const { fixture, formComponent } = setup({
      mode: 'edit',
      item: {
        item: { ...ACCOUNT, managedBy: null } as IamAccount,
        tenantOptions: [],
        roleOptions: [],
        tagOptions: [],
        clientOptions: [],
        langOptions: [],
      },
    });

    const saveButton = fixture.debugElement.query(By.css('button[type="submit"]'));
    const notice = fixture.debugElement.query(By.css('[hlmAlert]'));
    const title = fixture.debugElement.query(By.css('h1'));
    const cancelButton = fixture.debugElement.query(By.css('button:not([type="submit"])'));
    const breadcrumb = TestBed.inject(BreadcrumbService);
    expect(saveButton).not.toBeNull();
    expect(notice).toBeNull();
    expect(title.nativeElement.textContent).toContain('Edit');
    expect(formComponent.locked()).toBe(false);
    expect(cancelButton.nativeElement.textContent).toContain('Cancel');
    expect(cancelButton.nativeElement.textContent).not.toContain('Back');
    expect(breadcrumb.items()[1].translation).toBe('Edit');
  });
});

// T-307: the tenant selector searches the server through `useAsyncSearchList`; the detail
// seeds it from the resolver's first page and wires the form's search/loadMore outputs to it.
describe('AccountDetailComponent — async tenant selector wiring (T-307)', () => {
  const TENANTS = [
    { id: 't1', name: 'T1' },
    { id: 't2', name: 'T2' },
  ] as IamTenant[];
  const resolved: AccountResolverData = {
    item: ACCOUNT,
    tenantOptions: TENANTS,
    roleOptions: [],
    tagOptions: [],
    clientOptions: [],
    langOptions: [],
  };

  it('seeds the form with the resolver tenants as live options and as seed', () => {
    const { formComponent } = setup({ mode: 'edit', item: resolved });

    expect(formComponent.tenantOptions()).toEqual(TENANTS);
    expect(formComponent.tenantSeed()).toEqual(TENANTS);
  });

  it('replaces the live options with the server rows when the form emits tenantSearch', async () => {
    query.mockReturnValue(
      of({ data: { pagination: { count: 1, total: 1, rows: [{ id: 't9', name: 'Nine' }] } } }),
    );
    const { formComponent } = setup({ mode: 'edit', item: resolved });

    formComponent.tenantSearch.emit('nin');
    await vi.waitFor(() =>
      expect(formComponent.tenantOptions()).toEqual([{ id: 't9', name: 'Nine' }]),
    );

    const variables = query.mock.calls.at(-1)?.[0].variables.query;
    expect(variables.where).toBeDefined();
    expect(variables.offset).toBe(0);
    // the seed (which decides visibility and auto-select) is not affected by searches
    expect(formComponent.tenantSeed()).toEqual(TENANTS);
  });

  it('searches tenants only by their own name and code', async () => {
    query.mockReturnValue(of({ data: { pagination: { count: 0, total: 0, rows: [] } } }));
    const { formComponent } = setup({ mode: 'edit', item: resolved });

    formComponent.tenantSearch.emit('principal');
    await vi.waitFor(() => expect(query.mock.calls.length).toBeGreaterThan(0));

    const where = query.mock.calls.at(-1)?.[0].variables.query.where as {
      or: Record<string, unknown>[];
    };
    expect(where.or.flatMap((clause) => Object.keys(clause)).sort()).toEqual(['code', 'name']);
  });

  it('appends the next page when the form emits tenantLoadMore', async () => {
    const page = Array.from({ length: DEFAULT_PAGE_SIZE }, (_, i) => ({
      id: `s${i}`,
      name: `S${i}`,
    }));
    query.mockReturnValue(
      of({ data: { pagination: { count: 1, total: 1, rows: [{ id: 'extra', name: 'Extra' }] } } }),
    );
    const { formComponent } = setup({
      mode: 'edit',
      item: { ...resolved, tenantOptions: page as IamTenant[] },
    });

    formComponent.tenantLoadMore.emit();
    await vi.waitFor(() =>
      expect(formComponent.tenantOptions()).toHaveLength(DEFAULT_PAGE_SIZE + 1),
    );

    expect(query.mock.calls.at(-1)?.[0].variables.query.offset).toBe(DEFAULT_PAGE_SIZE);
  });
});
