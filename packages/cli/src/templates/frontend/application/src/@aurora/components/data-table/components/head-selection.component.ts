import { ChangeDetectionStrategy, Component } from '@angular/core';
import { HlmCheckboxImports } from '@spartan-ng/helm/checkbox';
import type { RowData } from '@tanstack/angular-table';
import { injectAuroraRenderContext, type AuroraHeaderContext } from '../lib/table-engine';

@Component({
  selector: 'au-head-selection',
  imports: [HlmCheckboxImports],
  host: {
    class: 'flex',
    'aria-label': 'Select all',
  },
  changeDetection: ChangeDetectionStrategy.Eager,
  template: `
    <hlm-checkbox
      [checked]="context.table.getIsAllRowsSelected()"
      [indeterminate]="
        context.table.getIsSomeRowsSelected() && !context.table.getIsAllRowsSelected()
      "
      (checkedChange)="context.table.toggleAllRowsSelected()"
    />
  `,
})
export class HeadSelection {
  protected readonly context = injectAuroraRenderContext<AuroraHeaderContext<RowData>>();
}
