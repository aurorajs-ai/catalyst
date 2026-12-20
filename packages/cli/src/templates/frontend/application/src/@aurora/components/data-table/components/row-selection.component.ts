import { ChangeDetectionStrategy, Component } from '@angular/core';
import { HlmCheckboxImports } from '@spartan-ng/helm/checkbox';
import type { RowData } from '@tanstack/angular-table';
import { injectAuroraRenderContext, type AuroraCellContext } from '../lib/table-engine';

@Component({
  selector: 'au-row-selection',
  imports: [HlmCheckboxImports],
  host: {
    class: 'flex',
    'aria-label': 'Select Row',
  },
  changeDetection: ChangeDetectionStrategy.Eager,
  template: `
    <hlm-checkbox
      [checked]="context.row.getIsSelected()"
      (checkedChange)="context.row.toggleSelected($event)"
    />
  `,
})
export class RowSelection {
  protected readonly context = injectAuroraRenderContext<AuroraCellContext<RowData>>();
}
