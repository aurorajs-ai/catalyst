/**
 * Value widget's editor — the `Type<unknown>` its `AuroraWidgetConfigContract.editor()`
 * (task 4.12, out of this run's scope) will lazy-resolve to. A thin wrapper that fixes
 * `kind: 'value'` on the shared `ReportWidgetConfigEditorComponent` (tasks.md 4.2/4.3):
 * `editor()` only promises a `Type<unknown>` with no room for an extra constructor
 * argument (design D4), so each widget needs its OWN component identity even though
 * all three delegate to the same shared editor.
 */
import { Component, input, output } from '@angular/core';
import { ReportWidgetConfigEditorComponent } from './report-widget-config-editor.component';

@Component({
  selector: 'au-value-report-widget-editor',
  imports: [ReportWidgetConfigEditorComponent],
  template: `
    <au-report-widget-config-editor
      [config]="config()"
      kind="value"
      (confirmed)="confirmed.emit($event)"
      (cancelled)="cancelled.emit()"
    />
  `,
})
export class ValueReportWidgetEditorComponent {
  readonly config = input<unknown>(null);
  readonly confirmed = output<unknown>();
  readonly cancelled = output<void>();
}
