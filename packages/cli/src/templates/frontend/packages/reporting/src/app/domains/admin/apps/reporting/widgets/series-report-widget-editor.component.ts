/**
 * Series widget's editor — see `value-report-widget-editor.component.ts` for why this
 * thin per-kind wrapper exists (tasks.md 4.2/4.3, design D4).
 */
import { Component, input, output } from '@angular/core';
import { ReportWidgetConfigEditorComponent } from './report-widget-config-editor.component';

@Component({
  selector: 'au-series-report-widget-editor',
  imports: [ReportWidgetConfigEditorComponent],
  template: `
    <au-report-widget-config-editor
      [config]="config()"
      kind="series"
      (confirmed)="confirmed.emit($event)"
      (cancelled)="cancelled.emit()"
    />
  `,
})
export class SeriesReportWidgetEditorComponent {
  readonly config = input<unknown>(null);
  readonly confirmed = output<unknown>();
  readonly cancelled = output<void>();
}
