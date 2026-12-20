import { Component, input } from '@angular/core';
import { TranslocoDirective } from '@jsverse/transloco';
import { NgIcon, provideIcons } from '@ng-icons/core';
import { lucideDownload } from '@ng-icons/lucide';
import { HlmButtonImports } from '@spartan-ng/helm/button';
import { HlmPopoverImports } from '@spartan-ng/helm/popover';
import type { RowData } from '@tanstack/angular-table';
import { generateExportCsv } from '../../../composables/atoms/data-table/use-table-export';
import type { AuroraTable } from '../lib/table-engine';
import type { LabeledColumn } from '../types';

@Component({
  selector: 'au-table-export',
  imports: [NgIcon, TranslocoDirective, HlmButtonImports, HlmPopoverImports],
  providers: [provideIcons({ lucideDownload })],
  host: { class: 'block' },
  template: `
    <hlm-popover
      *transloco="let t"
      align="end"
    >
      <button
        hlmPopoverTrigger
        hlmBtn
        variant="outline"
        size="sm"
      >
        <ng-icon
          name="lucideDownload"
          class="sm:mr-1"
        />
        <span class="hidden sm:inline">{{ t('Export') }}</span>
      </button>
      <hlm-popover-content
        *hlmPopoverPortal
        class="flex w-44 flex-col gap-1 p-2"
      >
        <button
          class="hover:bg-accent flex w-full items-center gap-2 rounded-md px-3 py-1.5 text-sm transition-colors"
          (click)="exportCSV()"
        >
          {{ t('DownloadCSV') }}
        </button>
        <button
          class="hover:bg-accent flex w-full items-center gap-2 rounded-md px-3 py-1.5 text-sm transition-colors"
          (click)="exportExcel()"
        >
          {{ t('DownloadExcel') }}
        </button>
      </hlm-popover-content>
    </hlm-popover>
  `,
})
export class TableExport<T extends RowData> {
  readonly table = input.required<AuroraTable<T>>();
  readonly columns = input.required<LabeledColumn[]>();
  readonly filename = input('export');

  exportCSV() {
    this.downloadFile(
      generateExportCsv(this.table(), this.columns()),
      `${this.filename()}.csv`,
      'text/csv',
    );
  }

  exportExcel() {
    this.downloadFile(
      generateExportCsv(this.table(), this.columns()),
      `${this.filename()}.xls`,
      'application/vnd.ms-excel',
    );
  }

  private downloadFile(content: string, filename: string, mimeType: string) {
    const bom = '\uFEFF';
    const blob = new Blob([bom + content], { type: `${mimeType};charset=utf-8` });
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = filename;
    a.click();
    URL.revokeObjectURL(url);
  }
}
