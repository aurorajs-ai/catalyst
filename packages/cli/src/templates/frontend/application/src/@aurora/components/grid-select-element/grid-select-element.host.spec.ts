import '@angular/compiler';
import { Component, signal } from '@angular/core';
import { type ComponentFixture, TestBed } from '@angular/core/testing';
import { form, FormField } from '@angular/forms/signals';
import { By } from '@angular/platform-browser';
import { TranslocoTestingModule } from '@jsverse/transloco';
import { of } from 'rxjs';
import { usePaginatedDataTable } from '../../composables/presets/use-paginated-data-table';
import type { DataTableColumnDef, DataTableData, ServerTableState } from '../data-table/types';
import { GridPickDialog } from '../grid-pick-dialog/grid-pick-dialog.component';
import { GridSelectElement } from './grid-select-element.component';

interface Subdomain {
  id: string;
  code: string;
  boundedContext: { name: string };
}

const ROWS: Subdomain[] = [
  { id: 's1', code: 'A', boundedContext: { name: 'Iam' } },
  { id: 's2', code: 'B', boundedContext: { name: 'Sales' } },
];

const COLUMNS: DataTableColumnDef<Subdomain>[] = [
  { id: 'code', header: 'Code', accessorKey: 'code' },
  { id: 'boundedContext.name', header: 'Context', accessorKey: 'boundedContext.name' },
];

const paginate = vi.fn((_input: unknown) =>
  of<DataTableData<Subdomain>>({ count: ROWS.length, total: 35, rows: ROWS }),
);

/**
 * Mirrors the generated host (role-detail `setCandidatesState`): `usePaginatedDataTable` over a
 * stubbed paginate, atoms set DIRECTLY from `stateChange`, one refetch with the final state.
 */
@Component({
  selector: 'au-grid-select-element-host-test',
  imports: [GridSelectElement],
  template: `
    <au-grid-select-element
      [columns]="columns"
      [data]="table.data()"
      [loading]="table.loading()"
      (stateChange)="setState($event)"
    />
  `,
})
class Host {
  protected readonly columns = COLUMNS;
  protected readonly table = usePaginatedDataTable<Subdomain>({
    paginate: (input) => paginate(input),
    columns: COLUMNS,
    searchableColumnIds: ['code', 'boundedContext.name'],
  });

  protected setState(state: ServerTableState): void {
    this.table.sort.set(state.sorting);
    this.table.pagination.set(state.pagination);
    this.table.filters.set(state.filter);
    this.table.search.set(state.search);
    void this.table.refetch();
  }
}

describe('GridSelectElement hosted by usePaginatedDataTable', () => {
  let fixture: ComponentFixture<Host>;

  const dialog = (): GridPickDialog<Subdomain> =>
    fixture.debugElement.query(By.directive(GridPickDialog)).componentInstance;
  const settle = async (ms = 0): Promise<void> => {
    await new Promise((resolve) => setTimeout(resolve, ms));
    fixture.detectChanges();
  };

  beforeEach(async () => {
    paginate.mockClear();
    TestBed.configureTestingModule({
      imports: [
        Host,
        TranslocoTestingModule.forRoot({
          langs: { en: {} },
          translocoConfig: { defaultLang: 'en', availableLangs: ['en'] },
          preloadLangs: true,
        }),
      ],
    });
    fixture = TestBed.createComponent(Host);
    fixture.detectChanges();
    (fixture.nativeElement.querySelector('button') as HTMLButtonElement).click();
    fixture.detectChanges();
    await settle();
    fixture.detectChanges();
  });

  it('requests the first page when the dialog opens', () => {
    expect(paginate).toHaveBeenCalledTimes(1);
    expect(paginate.mock.calls[0][0]).toMatchObject({ query: { offset: 0, limit: 10 } });
  });

  it('requests offset 10 and limit 10 on the next page', async () => {
    paginate.mockClear();

    // biome-ignore lint/suspicious/noExplicitAny: read the protected table binding
    (dialog() as any).binding.table.nextPage();
    await settle();

    expect(paginate).toHaveBeenCalledTimes(1);
    expect(paginate.mock.calls[0][0]).toMatchObject({ query: { offset: 10, limit: 10 } });
  });

  it('sends the search from page 2 at offset 0, over the searchable relation column too', async () => {
    // biome-ignore lint/suspicious/noExplicitAny: read the protected table binding
    (dialog() as any).binding.table.nextPage();
    await settle();
    paginate.mockClear();

    // biome-ignore lint/suspicious/noExplicitAny: invoke the protected search handler
    (dialog() as any).onSearchEmit('iam');
    fixture.detectChanges();
    await vi.waitFor(
      () => {
        fixture.detectChanges();
        expect(paginate).toHaveBeenCalled();
      },
      { timeout: 4000 },
    );
    await settle();

    expect(paginate).toHaveBeenCalledTimes(1);
    const { query } = paginate.mock.calls[0][0] as { query: Record<string, unknown> };
    expect(query).toMatchObject({
      offset: 0,
      where: {
        or: [{ code: { iLike: '%iam%' } }, { boundedContext: { name: { iLike: '%iam%' } } }],
      },
    });
  });
});

/**
 * Mirrors the generated form: the field holds `<rel>Id: string | null`, the component is bound with
 * `[formField]`, and `submit()` emits the model as it stands.
 */
@Component({
  selector: 'au-grid-select-element-form-host-test',
  imports: [GridSelectElement, FormField],
  template: `
    <au-grid-select-element
      [formField]="signalForm.subdomainId"
      [columns]="columns"
      [data]="emptyPage"
      [selected]="{ id: 's1', code: 'IAM-USERS', boundedContext: { name: 'iam' } }"
      [displayWith]="displayWith"
      showClear
    />
  `,
})
class FormHost {
  protected readonly columns = COLUMNS;
  protected readonly emptyPage: DataTableData<Subdomain> = { count: 0, total: 0, rows: [] };
  protected readonly displayWith = (row: Subdomain): string => row.code;
  readonly model = signal<{ subdomainId: string | null }>({ subdomainId: 's1' });
  readonly signalForm = form(this.model);
}

describe('GridSelectElement bound to a Signal Forms field', () => {
  it('leaves null in the form model when the clear button is pressed', () => {
    TestBed.configureTestingModule({
      imports: [
        FormHost,
        TranslocoTestingModule.forRoot({
          langs: { en: {} },
          translocoConfig: { defaultLang: 'en', availableLangs: ['en'] },
          preloadLangs: true,
        }),
      ],
    });
    const fixture = TestBed.createComponent(FormHost);
    fixture.detectChanges();
    const clear: HTMLButtonElement | null = fixture.nativeElement.querySelector(
      'button[data-slot="grid-select-clear"]',
    );

    clear?.click();
    fixture.detectChanges();

    expect(clear).not.toBeNull();
    expect(fixture.componentInstance.model()).toEqual({ subdomainId: null });
  });
});
