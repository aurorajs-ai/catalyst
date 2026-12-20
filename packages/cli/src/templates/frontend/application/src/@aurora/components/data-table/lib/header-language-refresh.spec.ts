import '@angular/compiler';
import { Component, inject } from '@angular/core';
import { TestBed } from '@angular/core/testing';
import { TranslocoService, TranslocoTestingModule } from '@jsverse/transloco';
import { firstValueFrom } from 'rxjs';
import { useStaticDataTable } from '../../../composables/presets/use-static-data-table';
import type { DataTableColumnDef } from '../types';
import { AuroraRender } from './table-engine';

interface Row {
  id: string;
}

// Headers go through the real FlexRender: it caches the header function in a `computed`, so only
// a signal read inside that function makes it run again (the engine used to re-run it every cycle).
@Component({
  selector: 'au-header-language-host',
  imports: [AuroraRender],
  template: `
    @for (group of table.getHeaderGroups(); track group.id) {
      @for (header of group.headers; track header.id) {
        <div [attr.data-column]="header.column.id">
          <ng-container
            *flexRender="header.column.columnDef.header; props: header.getContext(); let headerText"
          >
            <span [innerHTML]="headerText"></span>
          </ng-container>
        </div>
      }
    }
    @for (row of table.getRowModel().rows; track row.id) {
      @for (cell of row.getVisibleCells(); track cell.id) {
        <div [attr.data-cell]="cell.column.id">
          <ng-container
            *flexRender="cell.column.columnDef.cell; props: cell.getContext(); let cellText"
          >
            <span [innerHTML]="cellText"></span>
          </ng-container>
        </div>
      }
    }
  `,
})
class Host {
  private readonly translator = inject(TranslocoService);

  readonly table = useStaticDataTable<Row>({
    rows: () => [{ id: '1' }],
    columns: [
      { id: 'plain', label: () => this.translator.translate('Name') },
      { id: 'sortable', sortable: true, label: () => this.translator.translate('Name') },
      { id: 'scoped', label: () => this.translator.translate('sc.Name') },
      // A column that declares its own header (the generator does for many-to-many columns).
      { id: 'explicit', header: () => this.translator.translate('Name') },
      { id: 'cell', cell: () => this.translator.translate('Name') },
      { id: 'scopedCell', cell: () => this.translator.translate('sc.Name') },
    ] satisfies DataTableColumnDef<Row>[],
  }).table;
}

async function setup(preloadLangs: boolean) {
  TestBed.configureTestingModule({
    imports: [
      TranslocoTestingModule.forRoot({
        langs: {
          en: { Name: 'Name' },
          es: { Name: 'Nombre' },
          'sc/en': { Name: 'Scoped name' },
        },
        translocoConfig: { defaultLang: 'en', availableLangs: ['en', 'es'] },
        preloadLangs,
      }),
    ],
  });
  const fixture = TestBed.createComponent(Host);
  fixture.detectChanges();
  await fixture.whenStable();
  const text = (column: string): string =>
    fixture.nativeElement.querySelector(`[data-column="${column}"]`).textContent.trim();
  const cellText = (column: string): string =>
    fixture.nativeElement.querySelector(`[data-cell="${column}"]`).textContent.trim();
  return { fixture, text, cellText, translator: TestBed.inject(TranslocoService) };
}

describe('header labels through FlexRender', () => {
  it('refresh a plain and a sortable header when the active language changes', async () => {
    const { fixture, text, translator } = await setup(true);
    expect(text('plain')).toBe('Name');
    expect(text('sortable')).toBe('Name');

    translator.setActiveLang('es');
    await fixture.whenStable();
    fixture.detectChanges();

    expect(text('plain')).toBe('Nombre');
    expect(text('sortable')).toBe('Nombre');
  });

  it('refresh a header the column declares itself when the active language changes', async () => {
    const { fixture, text, translator } = await setup(true);
    expect(text('explicit')).toBe('Name');

    translator.setActiveLang('es');
    await fixture.whenStable();
    fixture.detectChanges();

    expect(text('explicit')).toBe('Nombre');
  });

  it('refresh a translated cell when the active language changes', async () => {
    const { fixture, cellText, translator } = await setup(true);
    expect(cellText('cell')).toBe('Name');

    translator.setActiveLang('es');
    await fixture.whenStable();
    fixture.detectChanges();

    expect(cellText('cell')).toBe('Nombre');
  });

  it('replace a raw key a cell rendered before its scope finished loading', async () => {
    const { fixture, cellText, translator } = await setup(false);
    expect(cellText('scopedCell')).toBe('sc.Name');

    await firstValueFrom(translator.load('sc/en'));
    await fixture.whenStable();
    fixture.detectChanges();

    expect(cellText('scopedCell')).toBe('Scoped name');
  });

  it('replace a raw key rendered before its scope translations finished loading', async () => {
    const { fixture, text, translator } = await setup(false);
    expect(text('scoped')).toBe('sc.Name');

    await firstValueFrom(translator.load('sc/en'));
    await fixture.whenStable();
    fixture.detectChanges();

    expect(text('scoped')).toBe('Scoped name');
  });
});
