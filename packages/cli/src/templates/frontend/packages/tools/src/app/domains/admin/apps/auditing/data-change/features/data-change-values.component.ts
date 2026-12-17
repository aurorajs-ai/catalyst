import { Component, computed, input } from '@angular/core';
import { provideTranslocoScope, TranslocoDirective } from '@jsverse/transloco';
import { HlmTableImports } from '@spartan-ng/helm/table';

type RecordedValues = Record<string, unknown> | null | undefined;

interface ValueRow {
  after: string;
  before: string;
  column: string;
}

/** A column absent from the recorded side is empty; a recorded null is shown as `null`. */
function display(values: RecordedValues, column: string): string {
  if (!values || !Object.hasOwn(values, column)) return '';
  const value = values[column];

  return typeof value === 'string' ? value : JSON.stringify(value);
}

/**
 * Before and after values of one data-change record, one row per column of the union of both
 * sides. Masked columns arrive from the backend as the string `[masked]` and are shown as is.
 */
@Component({
  selector: 'auditing-data-change-values',
  imports: [TranslocoDirective, HlmTableImports],
  providers: [provideTranslocoScope('auditing')],
  template: `
    <ng-container *transloco="let t; scope: 'auditing'">
      @if (rows().length === 0) {
        <p
          class="text-muted-foreground text-sm"
          data-empty
        >
          {{ t('auditing.data-change.NoRecordedValues') }}
        </p>
      } @else {
        <div hlmTableContainer>
          <table hlmTable>
            <thead hlmTHead>
              <tr hlmTr>
                <th hlmTh>{{ t('auditing.data-change.Column') }}</th>
                <th hlmTh>{{ t('auditing.data-change.Before') }}</th>
                <th hlmTh>{{ t('auditing.data-change.After') }}</th>
              </tr>
            </thead>
            <tbody hlmTBody>
              @for (row of rows(); track row.column) {
                <tr
                  hlmTr
                  [attr.data-column]="row.column"
                >
                  <td hlmTd>{{ row.column }}</td>
                  <td
                    hlmTd
                    class="font-mono text-xs break-all"
                    data-cell="before"
                  >
                    {{ row.before }}
                  </td>
                  <td
                    hlmTd
                    class="font-mono text-xs break-all"
                    data-cell="after"
                  >
                    {{ row.after }}
                  </td>
                </tr>
              }
            </tbody>
          </table>
        </div>
      }
    </ng-container>
  `,
})
export default class AuditingDataChangeValuesComponent {
  readonly oldValue = input<RecordedValues>(null);
  readonly newValue = input<RecordedValues>(null);

  protected readonly rows = computed<ValueRow[]>(() => {
    const before = this.oldValue();
    const after = this.newValue();
    const columns = new Set([...Object.keys(before ?? {}), ...Object.keys(after ?? {})]);

    return [...columns].map((column) => ({
      after: display(after, column),
      before: display(before, column),
      column,
    }));
  });
}
