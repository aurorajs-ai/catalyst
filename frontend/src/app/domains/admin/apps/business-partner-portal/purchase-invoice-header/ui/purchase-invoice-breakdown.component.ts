import { Component, computed, input } from '@angular/core';
import { FormField, type FieldTree } from '@angular/forms/signals';
import { provideTranslocoScope, TranslocoDirective } from '@jsverse/transloco';
import { HlmAlertImports } from '@spartan-ng/helm/alert';
import { HlmFieldImports } from '@spartan-ng/helm/field';
import { HlmInputImports } from '@spartan-ng/helm/input';
import { HlmSwitchImports } from '@spartan-ng/helm/switch';
import { HlmTableImports } from '@spartan-ng/helm/table';
import {
  formatAmount,
  type PassThroughTaxIds,
  type PurchaseInvoiceReviewView,
  type PurchaseInvoiceReviewWarning,
  type ReviewBreakdownModel,
} from '../data-access/purchase-invoice-review.derive';

interface AmountMismatchDetail {
  expectedAmount?: number;
  readAmount?: number;
}

/**
 * The tax breakdown (tax, taxable base, amount), the subtotal and the total of the invoice, with
 * the switch between automatic and manual amounts. Every figure is what the preview derived; the
 * total is derived and never editable. In manual mode each amount is an
 * input bound to its own row of the form.
 */
@Component({
  selector: 'au-purchase-invoice-breakdown',
  imports: [
    FormField,
    TranslocoDirective,
    HlmAlertImports,
    HlmFieldImports,
    HlmInputImports,
    HlmSwitchImports,
    HlmTableImports,
  ],
  providers: [provideTranslocoScope('business-partner-portal')],
  host: { class: 'block' },
  template: `
    <ng-container *transloco="let t; scope: 'business-partner-portal'">
      @if (view(); as current) {
        <div class="flex flex-col gap-4">
          <div hlmTableContainer>
            <table hlmTable>
              <thead hlmTHead>
                <tr hlmTr>
                  <th hlmTh>
                    {{ t('business-partner-portal.purchase-invoice-header.BreakdownTax') }}
                  </th>
                  <th
                    class="text-right"
                    hlmTh
                  >
                    {{ t('business-partner-portal.purchase-invoice-header.BreakdownBase') }}
                  </th>
                  <th
                    class="w-44 text-right"
                    hlmTh
                  >
                    {{ t('business-partner-portal.purchase-invoice-header.BreakdownAmount') }}
                  </th>
                </tr>
              </thead>
              <tbody hlmTBody>
                @for (row of current.taxBreakdowns; track row.key) {
                  <tr
                    data-testid="breakdown-row"
                    hlmTr
                  >
                    <td hlmTd>
                      {{ taxText(row, t) }}
                      @for (warning of rowWarnings(row.key); track $index) {
                        <p
                          data-testid="breakdown-warning"
                          role="alert"
                          class="text-destructive mt-1 text-xs"
                        >
                          {{ warningText(warning, t) }}
                        </p>
                      }
                    </td>
                    <td
                      class="text-right tabular-nums"
                      hlmTd
                    >
                      {{ amountText(row.base) }}
                    </td>
                    <td
                      class="text-right tabular-nums"
                      hlmTd
                    >
                      @if (
                        isManual() && isEditing() && !isPassThrough(row) && amountFieldOf(row.key);
                        as field
                      ) {
                        <input
                          data-testid="breakdown-amount-input"
                          type="number"
                          class="text-right"
                          [attr.aria-label]="
                            t('business-partner-portal.purchase-invoice-header.BreakdownAmount')
                          "
                          [formField]="field"
                          step="0.01"
                          hlmInput
                        />
                      } @else {
                        {{ amountText(row.amount) }}
                      }
                    </td>
                  </tr>
                }
              </tbody>
            </table>
          </div>

          @if (isEditing() && current.unassignedReadTaxBreakdowns.length > 0) {
            <div class="flex flex-col gap-2">
              @for (row of current.unassignedReadTaxBreakdowns; track $index) {
                <div
                  data-testid="unassigned-read-row"
                  class="text-muted-foreground flex items-center justify-between gap-3 text-sm"
                >
                  <span>
                    {{ t('business-partner-portal.purchase-invoice-header.UnassignedReadTax') }}
                    @if (readRowText(row); as detail) {
                      ({{ detail }})
                    }
                  </span>
                  <span class="tabular-nums">{{ amountText(row.amount) }}</span>
                </div>
              }
              <div
                data-testid="unassigned-read-warning"
                variant="destructive"
                hlmAlert
              >
                <p hlmAlertDescription>
                  {{
                    t('business-partner-portal.purchase-invoice-header.UnassignedReadTaxWarning')
                  }}
                </p>
              </div>
            </div>
          }

          <div class="flex flex-wrap items-center justify-between gap-3">
            @if (isEditing() && hasManualTaxAmounts(); as manualField) {
              <hlm-field class="w-auto">
                <!-- No 'for': the label wraps the switch, so a click on the text toggles it; and
                     has-data-checked:bg-transparent cancels the card tint HlmFieldLabel paints
                     around a checked control. -->
                <label
                  data-testid="amount-mode"
                  class="flex items-center has-data-checked:bg-transparent dark:has-data-checked:bg-transparent"
                  hlmFieldLabel
                >
                  <hlm-switch
                    class="mr-2"
                    [formField]="manualField"
                  />
                  {{ modeText(t) }}
                </label>
              </hlm-field>
            } @else {
              <p
                data-testid="amount-mode"
                class="text-muted-foreground text-sm"
              >
                {{ modeText(t) }}
              </p>
            }
            <dl class="ml-auto grid grid-cols-[auto_auto] gap-x-6 gap-y-1 text-sm">
              <dt class="text-muted-foreground">
                {{ t('business-partner-portal.purchase-invoice-header.Subtotal') }}
              </dt>
              <dd
                data-testid="subtotal"
                class="text-right tabular-nums"
              >
                {{ amountText(current.subtotal) }}
              </dd>
              <dt class="text-muted-foreground">
                {{ t('business-partner-portal.purchase-invoice-header.TaxAmount') }}
              </dt>
              <dd
                data-testid="tax-amount"
                class="text-right tabular-nums"
              >
                {{ amountText(current.taxAmount) }}
              </dd>
              <dt class="font-semibold">
                {{ t('business-partner-portal.purchase-invoice-header.TotalAmount') }}
              </dt>
              <dd
                data-testid="total"
                class="text-right font-semibold tabular-nums"
              >
                {{ amountText(current.totalAmount) }}
              </dd>
            </dl>
          </div>

          @if (totalWarning()) {
            <div
              data-testid="total-warning"
              variant="destructive"
              hlmAlert
            >
              <p hlmAlertDescription>
                {{
                  t('business-partner-portal.purchase-invoice-header.TotalMismatch', {
                    expected: amountText(totalWarning()?.expectedAmount),
                    read: amountText(totalWarning()?.readAmount),
                  })
                }}
              </p>
            </div>
          }
        </div>
      }
    </ng-container>
  `,
})
export class PurchaseInvoiceBreakdown {
  // inputs
  readonly view = input<PurchaseInvoiceReviewView | null>(null);
  readonly mode = input<'view' | 'edit'>('view');
  /** The `taxBreakdowns` field of the invoice form, where the typed manual amounts live. */
  readonly breakdowns = input<FieldTree<ReviewBreakdownModel[]> | null>(null);
  /** The `hasManualTaxAmounts` field of the invoice form. */
  readonly hasManualTaxAmounts = input<FieldTree<boolean> | null>(null);

  /** Names of the catalog taxes by id: a row read by the extraction carries none. */
  readonly taxNames = input<Record<string, string>>({});
  /** Catalog taxes of category PASS_THROUGH: the amount of their row is the base, never typed. */
  readonly passThroughTaxIds = input<PassThroughTaxIds>(new Set());

  // signals
  protected readonly isEditing = computed(() => this.mode() === 'edit');
  protected readonly isManual = computed(() => this.hasManualTaxAmounts()?.().value() ?? false);
  /** The non-blocking warning that the derived total differs from the one the document read. */
  protected readonly totalWarning = computed(() => {
    const warning = this.view()?.warnings.invoice.find(
      ({ code }) => code === 'TOTAL_AMOUNT_MISMATCH',
    );

    return warning ? ((warning.detail ?? {}) as AmountMismatchDetail) : null;
  });

  protected readonly amountText = formatAmount;

  protected isPassThrough(row: { taxId?: string | null }): boolean {
    return row.taxId != null && this.passThroughTaxIds().has(row.taxId);
  }

  protected modeText(t: (key: string) => string): string {
    return t(
      this.isManual()
        ? 'business-partner-portal.purchase-invoice-header.ManualAmounts'
        : 'business-partner-portal.purchase-invoice-header.AutomaticAmounts',
    );
  }

  /** The catalog name when the row has a catalog tax, else what the row read, else a placeholder. */
  protected taxText(
    row: { taxId?: string | null; label?: string | null; percentage?: number | null },
    t: (key: string) => string,
  ): string {
    const catalogName = row.taxId ? this.taxNames()[row.taxId] : undefined;
    if (catalogName) return catalogName;

    const read = [row.label, row.percentage == null ? null : `${row.percentage}%`]
      .filter((part) => part)
      .join(' ');

    return read || t('business-partner-portal.purchase-invoice-header.UnidentifiedTax');
  }

  /** What the document read besides the amount: label, percentage and base, when it gave them. */
  protected readRowText(row: {
    label?: string | null;
    percentage?: number | null;
    base?: number | null;
  }): string {
    return [
      row.label,
      row.percentage == null ? null : `${row.percentage}%`,
      row.base == null ? null : formatAmount(row.base),
    ]
      .filter((part) => part)
      .join(' · ');
  }

  protected rowWarnings(key: string): PurchaseInvoiceReviewWarning[] {
    return this.view()?.warnings.breakdowns[key] ?? [];
  }

  protected warningText(
    warning: PurchaseInvoiceReviewWarning,
    t: (key: string, params?: Record<string, unknown>) => string,
  ): string {
    if (warning.code === 'TAX_AMOUNT_MISMATCH') {
      const detail = (warning.detail ?? {}) as AmountMismatchDetail;

      return t('business-partner-portal.purchase-invoice-header.RowAmountMismatch', {
        expected: formatAmount(detail.expectedAmount),
        read: formatAmount(detail.readAmount),
      });
    }

    return t('business-partner-portal.purchase-invoice-header.TaxUnmatched');
  }

  protected amountFieldOf(key: string): FieldTree<number | null> | null {
    for (const row of this.breakdowns() ?? []) {
      if (row().value().key === key) return row.amount;
    }

    return null;
  }
}
