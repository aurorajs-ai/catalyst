import { CdkDrag, CdkDragHandle, CdkDropList, type CdkDragDrop } from '@angular/cdk/drag-drop';
import { NgTemplateOutlet } from '@angular/common';
import { Component, computed, input, linkedSignal, output, signal } from '@angular/core';
import { FormField, type FieldTree } from '@angular/forms/signals';
import {
  CustomFieldCaptureForm,
  isCustomFieldValueMissing,
  MultipleSearchSelect,
  ValidationMessagePipe,
  type CustomFieldCaptureGroup,
  type MultipleSearchSelectOption,
} from '@aurora';
import { provideTranslocoScope, TranslocoDirective } from '@jsverse/transloco';
import { NgIcon, provideIcons } from '@ng-icons/core';
import {
  lucideGripVertical,
  lucidePlus,
  lucideSettings2,
  lucideSlidersHorizontal,
  lucideTrash2,
  lucideTriangleAlert,
  lucideX,
} from '@ng-icons/lucide';
import { HlmAlertImports } from '@spartan-ng/helm/alert';
import { HlmBadgeImports } from '@spartan-ng/helm/badge';
import { HlmButtonImports } from '@spartan-ng/helm/button';
import { HlmFieldImports } from '@spartan-ng/helm/field';
import { HlmInputImports } from '@spartan-ng/helm/input';
import { HlmPopoverImports } from '@spartan-ng/helm/popover';
import { HlmSwitchImports } from '@spartan-ng/helm/switch';
import { HlmTableImports } from '@spartan-ng/helm/table';
import { HlmTooltipImports } from '@spartan-ng/helm/tooltip';
import {
  detectLineColumns,
  formatAmount,
  groupLineTaxWarningCauses,
  lineTaxText,
  lineTaxWarningCauseText,
  reviewWarningText,
  type DiscountSource,
  type PurchaseInvoiceReviewView,
  type PurchaseInvoiceReviewWarning,
  type ReviewPositionModel,
  type ReviewTaxModel,
  type ReviewViewTax,
} from '../data-access/purchase-invoice-review.derive';

export interface LineMove {
  previousIndex: number;
  currentIndex: number;
}

export interface LineTaxesChange {
  positionId: string;
  taxIds: string[];
}

export interface UnmatchedTaxRemoval {
  positionId: string;
  taxRowId: string;
}

/**
 * The lines of the invoice as a table: description, optional quantity, unit price and discount
 * columns, taxes and the amount per row (read-only; typed only while quantity and unit price are hidden), a custom-fields toggle and a delete button per
 * row, and an expandable panel with the line's custom fields. It binds the form fields it is handed
 * and reports what the reviewer asked for (add, delete, move, taxes picked); applying it to the
 * model belongs to the container. The line amount and the amounts under a tax come from the
 * preview, never from here. Which optional columns show is decided by the invoice (see
 * `detectLineColumns`), and the person can show or hide each group from the options control.
 */
@Component({
  selector: 'au-purchase-invoice-lines-grid',
  imports: [
    CdkDrag,
    CdkDragHandle,
    CdkDropList,
    FormField,
    TranslocoDirective,
    NgIcon,
    NgTemplateOutlet,
    HlmAlertImports,
    HlmBadgeImports,
    HlmButtonImports,
    HlmFieldImports,
    HlmInputImports,
    HlmPopoverImports,
    HlmSwitchImports,
    HlmTableImports,
    HlmTooltipImports,
    MultipleSearchSelect,
    CustomFieldCaptureForm,
    ValidationMessagePipe,
  ],
  providers: [
    provideTranslocoScope('business-partner-portal'),
    provideIcons({
      lucideGripVertical,
      lucidePlus,
      lucideSettings2,
      lucideSlidersHorizontal,
      lucideTrash2,
      lucideTriangleAlert,
      lucideX,
    }),
  ],
  host: { class: 'block' },
  template: `
    <ng-container *transloco="let t; scope: 'business-partner-portal'">
      @if (warningCauses(); as causes) {
        @if (causes.length > 0) {
          <div
            data-testid="line-tax-warnings-summary"
            class="mb-3"
            variant="destructive"
            hlmAlert
          >
            <div hlmAlertDescription>
              <ul class="flex flex-col gap-1">
                @for (cause of causes; track $index) {
                  <li
                    data-testid="line-tax-warnings-summary-row"
                    class="flex items-center gap-2"
                  >
                    <ng-icon
                      name="lucideTriangleAlert"
                      aria-hidden="true"
                    />
                    <span class="font-medium">{{ taxText(cause.tax) }}</span>
                    <span>{{ causeText(cause.warning.code, t) }}</span>
                    <span class="ml-auto tabular-nums">{{ linesText(cause.lineCount, t) }}</span>
                  </li>
                }
              </ul>
            </div>
          </div>
        }
      }
      <div hlmTableContainer>
        <table
          [cdkDropListDisabled]="!isEditing()"
          hlmTable
          cdkDropList
          (cdkDropListDropped)="onDrop($event)"
        >
          <thead hlmTHead>
            <tr hlmTr>
              @if (isEditing()) {
                <th
                  class="w-8"
                  hlmTh
                >
                  <span class="sr-only">
                    {{ t('business-partner-portal.purchase-invoice-header.ReorderColumn') }}
                  </span>
                </th>
              }
              <th hlmTh>
                {{ t('business-partner-portal.purchase-invoice-header.ColumnDescription') }}
              </th>
              @if (showQuantityPrice()) {
                <th
                  class="w-28 text-right"
                  hlmTh
                >
                  {{ t('business-partner-portal.purchase-invoice-header.ColumnQuantity') }}
                </th>
                <th
                  class="w-32 text-right"
                  hlmTh
                >
                  {{ t('business-partner-portal.purchase-invoice-header.ColumnUnitPrice') }}
                </th>
              }
              @if (showDiscount()) {
                <th
                  class="w-24 text-right"
                  hlmTh
                >
                  {{ t('business-partner-portal.purchase-invoice-header.ColumnDiscountPercent') }}
                </th>
                <th
                  class="w-32 text-right"
                  hlmTh
                >
                  {{ t('business-partner-portal.purchase-invoice-header.ColumnDiscountAmount') }}
                </th>
              }
              <th
                class="w-72"
                hlmTh
              >
                {{ t('business-partner-portal.purchase-invoice-header.ColumnTaxes') }}
              </th>
              <th
                class="w-40 text-right"
                hlmTh
              >
                <div class="flex items-center justify-end gap-1">
                  <hlm-popover align="end">
                    <button
                      data-testid="line-columns-options"
                      type="button"
                      class="-my-1"
                      [attr.aria-label]="
                        t('business-partner-portal.purchase-invoice-header.ColumnsOptions')
                      "
                      variant="ghost"
                      size="icon-xs"
                      hlmPopoverTrigger
                      hlmBtn
                    >
                      <ng-icon name="lucideSettings2" />
                    </button>
                    <hlm-popover-content
                      *hlmPopoverPortal
                      class="w-72 gap-3 p-3"
                    >
                      <hlm-field>
                        <label
                          data-testid="columns-quantity-price-toggle"
                          class="flex items-center has-data-checked:bg-transparent dark:has-data-checked:bg-transparent"
                          hlmFieldLabel
                        >
                          <hlm-switch
                            class="mr-2"
                            [checked]="showQuantityPrice()"
                            [disabled]="hasDiscount() || hasNonUnitQuantity()"
                            (checkedChange)="quantityPriceOverride.set($event)"
                          />
                          {{
                            t(
                              'business-partner-portal.purchase-invoice-header.ColumnsQuantityPrice'
                            )
                          }}
                        </label>
                      </hlm-field>
                      <hlm-field>
                        <label
                          data-testid="columns-discount-toggle"
                          class="flex items-center has-data-checked:bg-transparent dark:has-data-checked:bg-transparent"
                          hlmFieldLabel
                        >
                          <hlm-switch
                            class="mr-2"
                            [checked]="showDiscount()"
                            [disabled]="hasDiscount()"
                            (checkedChange)="discountOverride.set($event)"
                          />
                          {{ t('business-partner-portal.purchase-invoice-header.ColumnsDiscount') }}
                        </label>
                      </hlm-field>
                      @if (lockReasonKey(); as reasonKey) {
                        <p
                          data-testid="columns-lock-reason"
                          class="text-muted-foreground text-xs"
                        >
                          {{ t('business-partner-portal.purchase-invoice-header.' + reasonKey) }}
                        </p>
                      }
                    </hlm-popover-content>
                  </hlm-popover>
                  <span>
                    {{ t('business-partner-portal.purchase-invoice-header.ColumnAmount') }}
                  </span>
                </div>
              </th>
              @if (hasCustomFields()) {
                <th
                  data-testid="line-custom-fields-header"
                  class="w-10 text-center"
                  hlmTh
                >
                  <ng-template #customFieldsHelp>
                    {{ t('business-partner-portal.purchase-invoice-header.LineCustomFields') }}
                  </ng-template>
                  <span
                    data-testid="line-custom-fields-header-icon"
                    tabindex="0"
                    role="img"
                    class="text-muted-foreground inline-flex cursor-help"
                    [attr.aria-label]="
                      t('business-partner-portal.purchase-invoice-header.LineCustomFields')
                    "
                    [hlmTooltip]="customFieldsHelp"
                  >
                    <ng-icon name="lucideSlidersHorizontal" />
                  </span>
                </th>
              }
              @if (isEditing()) {
                <th
                  class="w-10"
                  hlmTh
                >
                  <span class="sr-only">
                    {{ t('business-partner-portal.purchase-invoice-header.ColumnActions') }}
                  </span>
                </th>
              }
            </tr>
          </thead>
          @if (positions(); as rows) {
            <!-- Tracked by the field state, which survives re-reading the collection (tracking the
                 field itself re-creates every row, NG0956) and, unlike the line id, can be asked
                 for a row that was just removed without throwing (NG01904). -->
            @for (row of rows; track row(); let index = $index) {
              @let position = row().value();
              <tbody
                [cdkDragDisabled]="!isEditing()"
                hlmTBody
                cdkDrag
              >
                <tr
                  data-testid="line-row"
                  hlmTr
                >
                  @if (isEditing()) {
                    <td hlmTd>
                      <button
                        data-testid="line-handle"
                        type="button"
                        class="cursor-grab"
                        [attr.aria-label]="
                          t('business-partner-portal.purchase-invoice-header.ReorderLine', {
                            position: index + 1,
                          })
                        "
                        variant="ghost"
                        size="icon-xs"
                        cdkDragHandle
                        hlmBtn
                        (keydown.arrowup)="shift($event, index, -1, rows.length)"
                        (keydown.arrowdown)="shift($event, index, 1, rows.length)"
                      >
                        <ng-icon name="lucideGripVertical" />
                      </button>
                    </td>
                  }
                  <td
                    class="w-2/3 align-top whitespace-normal"
                    hlmTd
                  >
                    @if (isEditing()) {
                      <hlm-field>
                        <input
                          data-testid="line-description"
                          [attr.aria-label]="
                            t('business-partner-portal.purchase-invoice-header.ColumnDescription')
                          "
                          [formField]="row.description"
                          hlmInput
                        />
                        @for (error of row.description().errors(); track error.kind) {
                          <hlm-field-error [validator]="error.kind">
                            {{ error | validationMessage }}
                          </hlm-field-error>
                        }
                      </hlm-field>
                    } @else {
                      <p class="wrap-break-word">{{ position.description }}</p>
                    }
                    @if (position.productCode) {
                      <p class="text-muted-foreground mt-1 text-xs">{{ position.productCode }}</p>
                    }
                  </td>
                  @if (showQuantityPrice()) {
                    <td
                      class="text-right align-top"
                      hlmTd
                    >
                      @if (isEditing()) {
                        <hlm-field>
                          <input
                            data-testid="line-quantity"
                            type="number"
                            class="text-right"
                            [attr.aria-label]="
                              t('business-partner-portal.purchase-invoice-header.ColumnQuantity')
                            "
                            [formField]="row.quantity"
                            step="any"
                            hlmInput
                          />
                          @for (error of row.quantity().errors(); track error.kind) {
                            <hlm-field-error [validator]="error.kind">
                              {{ error | validationMessage }}
                            </hlm-field-error>
                          }
                        </hlm-field>
                      } @else {
                        <span
                          data-testid="line-quantity"
                          class="tabular-nums"
                        >
                          {{ position.quantity }}
                        </span>
                      }
                    </td>
                    <td
                      class="text-right align-top"
                      hlmTd
                    >
                      @if (isEditing()) {
                        <hlm-field>
                          <input
                            data-testid="line-unit-price"
                            type="number"
                            class="text-right"
                            [attr.aria-label]="
                              t('business-partner-portal.purchase-invoice-header.ColumnUnitPrice')
                            "
                            [formField]="row.unitPrice"
                            step="any"
                            hlmInput
                          />
                          @for (error of row.unitPrice().errors(); track error.kind) {
                            <hlm-field-error [validator]="error.kind">
                              {{ error | validationMessage }}
                            </hlm-field-error>
                          }
                        </hlm-field>
                      } @else {
                        <span
                          data-testid="line-unit-price"
                          class="tabular-nums"
                        >
                          {{ amountText(position.unitPrice) }}
                        </span>
                      }
                    </td>
                  }
                  @if (showDiscount()) {
                    <td
                      class="text-right align-top"
                      hlmTd
                    >
                      @if (isEditing()) {
                        <input
                          data-testid="line-discount-percent"
                          type="number"
                          class="text-right"
                          [attr.aria-label]="
                            t(
                              'business-partner-portal.purchase-invoice-header.ColumnDiscountPercent'
                            )
                          "
                          [formField]="row.discountPercent"
                          step="0.01"
                          hlmInput
                          (input)="writeDiscount(row.discountSource, 'percent')"
                        />
                      } @else {
                        <span
                          data-testid="line-discount-percent"
                          class="tabular-nums"
                        >
                          {{ amountText(position.discountPercent) }} %
                        </span>
                      }
                    </td>
                    <td
                      class="text-right align-top"
                      hlmTd
                    >
                      @if (isEditing()) {
                        <input
                          data-testid="line-discount-amount"
                          type="number"
                          class="text-right"
                          [attr.aria-label]="
                            t(
                              'business-partner-portal.purchase-invoice-header.ColumnDiscountAmount'
                            )
                          "
                          [formField]="row.discountAmount"
                          step="0.0001"
                          hlmInput
                          (input)="writeDiscount(row.discountSource, 'amount')"
                        />
                      } @else {
                        <span
                          data-testid="line-discount-amount"
                          class="tabular-nums"
                        >
                          {{ amountText(position.discountAmount) }}
                        </span>
                      }
                    </td>
                  }
                  <td
                    class="align-top"
                    hlmTd
                  >
                    @if (isEditing()) {
                      <au-multiple-search-select
                        [emptyMessage]="t('NoResults')"
                        [options]="taxOptions()"
                        [placeholder]="
                          t('business-partner-portal.purchase-invoice-header.SelectTaxes')
                        "
                        [value]="catalogTaxIds(position)"
                        (valueChange)="
                          taxesChange.emit({ positionId: position.id, taxIds: $event })
                        "
                      />
                    }
                    <ul class="mt-1 flex flex-col gap-1">
                      @for (tax of taxesOf(position); track tax.id) {
                        @let reason = taxWarningReason(tax.id, t);
                        @if (isEditing() && tax.taxId !== null && !reason) {
                          <li class="flex items-center gap-2 text-xs">
                            <span class="text-muted-foreground">{{ taxText(tax) }}</span>
                            <span
                              data-testid="line-tax-amount"
                              class="ml-auto tabular-nums"
                            >
                              {{ amountText(tax.amount) }}
                            </span>
                          </li>
                        } @else if (tax.taxId !== null) {
                          <li class="flex items-center gap-2 text-xs">
                            <!-- Only a warned badge gets the tooltip: each one registers window listeners. -->
                            @if (reason) {
                              <span
                                tabindex="0"
                                [hlmTooltip]="reason"
                                variant="destructive"
                                hlmBadge
                              >
                                <ng-icon
                                  name="lucideTriangleAlert"
                                  aria-hidden="true"
                                />
                                {{ taxText(tax) }}
                                <span class="sr-only">{{ reason }}</span>
                              </span>
                            } @else {
                              <span
                                variant="outline"
                                hlmBadge
                              >
                                {{ taxText(tax) }}
                              </span>
                            }
                            <span
                              data-testid="line-tax-amount"
                              class="ml-auto tabular-nums"
                            >
                              {{ amountText(tax.amount) }}
                            </span>
                          </li>
                        } @else {
                          <li class="flex flex-wrap items-center gap-2 text-xs">
                            <ng-template #unmatchedRemove>
                              @if (isEditing()) {
                                <button
                                  data-testid="unmatched-tax-remove"
                                  type="button"
                                  [attr.aria-label]="
                                    t(
                                      'business-partner-portal.purchase-invoice-header.RemoveUnmatchedTax',
                                      { tax: tax.label }
                                    )
                                  "
                                  variant="ghost"
                                  size="icon-xs"
                                  hlmBtn
                                  (click)="
                                    unmatchedTaxRemove.emit({
                                      positionId: position.id,
                                      taxRowId: tax.id,
                                    })
                                  "
                                >
                                  <ng-icon name="lucideX" />
                                </button>
                              }
                            </ng-template>
                            @if (reason) {
                              <span
                                data-testid="unmatched-tax"
                                tabindex="0"
                                [hlmTooltip]="reason"
                                variant="destructive"
                                hlmBadge
                              >
                                <ng-icon
                                  name="lucideTriangleAlert"
                                  aria-hidden="true"
                                />
                                {{ tax.label }} {{ tax.percentage }}%
                                <span class="sr-only">{{ reason }}</span>
                                <ng-container *ngTemplateOutlet="unmatchedRemove" />
                              </span>
                            } @else {
                              <span
                                data-testid="unmatched-tax"
                                variant="secondary"
                                hlmBadge
                              >
                                {{ tax.label }} {{ tax.percentage }}%
                                <ng-container *ngTemplateOutlet="unmatchedRemove" />
                              </span>
                            }
                            <span
                              data-testid="line-tax-amount"
                              class="ml-auto tabular-nums"
                            >
                              {{ amountText(tax.amount) }}
                            </span>
                          </li>
                        }
                      }
                    </ul>
                  </td>
                  <!-- The amount is computed by the server. It is typed only while the quantity and
                       unit price columns are hidden: then it is the unit price (quantity 1, no discount). -->
                  <td
                    class="min-w-40 text-right align-top"
                    hlmTd
                  >
                    @if (isEditing() && !showQuantityPrice()) {
                      <hlm-field>
                        <input
                          data-testid="line-amount"
                          type="number"
                          class="text-right"
                          [attr.aria-label]="
                            t('business-partner-portal.purchase-invoice-header.ColumnAmount')
                          "
                          [formField]="row.unitPrice"
                          step="any"
                          hlmInput
                          (input)="writeTypedAmount(row)"
                        />
                        @for (error of row.unitPrice().errors(); track error.kind) {
                          <hlm-field-error [validator]="error.kind">
                            {{ error | validationMessage }}
                          </hlm-field-error>
                        }
                      </hlm-field>
                    } @else {
                      <span
                        data-testid="line-amount"
                        class="tabular-nums"
                        [class.text-muted-foreground]="isEditing()"
                      >
                        {{ amountText(position.positionTotal) }}
                      </span>
                    }
                  </td>
                  @if (hasCustomFields()) {
                    <td
                      class="text-center align-top"
                      hlmTd
                    >
                      @let filled = filledCustomFields(position);
                      <button
                        data-testid="line-custom-fields-toggle"
                        type="button"
                        class="relative -my-0.5"
                        [attr.aria-expanded]="expanded().has(position.id)"
                        [attr.aria-label]="
                          filled > 0
                            ? t(
                                'business-partner-portal.purchase-invoice-header.LineCustomFieldsFilled',
                                { count: filled }
                              )
                            : t('business-partner-portal.purchase-invoice-header.LineCustomFields')
                        "
                        variant="ghost"
                        size="icon-xs"
                        hlmBtn
                        (click)="toggleCustomFields(position.id)"
                      >
                        <ng-icon name="lucideSlidersHorizontal" />
                        @if (filled > 0) {
                          <span
                            data-testid="line-custom-fields-count"
                            aria-hidden="true"
                            class="absolute -top-0.5 -right-1.5 h-4 min-w-4 justify-center px-1 text-[10px]"
                            hlmBadge
                          >
                            {{ filled }}
                          </span>
                        }
                      </button>
                    </td>
                  }
                  @if (isEditing()) {
                    <td
                      class="align-top"
                      hlmTd
                    >
                      <button
                        data-testid="line-delete"
                        type="button"
                        class="text-destructive -my-0.5"
                        [attr.aria-label]="
                          t('business-partner-portal.purchase-invoice-header.DeleteLine')
                        "
                        variant="ghost"
                        size="icon-xs"
                        hlmBtn
                        (click)="lineRemove.emit(position.id)"
                      >
                        <ng-icon name="lucideTrash2" />
                      </button>
                    </td>
                  }
                </tr>
                @if (expanded().has(position.id)) {
                  <tr
                    data-testid="line-custom-fields"
                    hlmTr
                  >
                    <td
                      [attr.colspan]="columnCount()"
                      hlmTd
                    >
                      <au-custom-field-capture-form
                        [fields]="row.customFieldValues"
                        [groups]="lineGroups()"
                      />
                    </td>
                  </tr>
                }
              </tbody>
            } @empty {
              <tbody hlmTBody>
                <tr hlmTr>
                  <td
                    data-testid="no-lines"
                    class="text-muted-foreground"
                    [attr.colspan]="columnCount()"
                    hlmTd
                  >
                    {{ t('business-partner-portal.purchase-invoice-header.NoLines') }}
                  </td>
                </tr>
              </tbody>
            }
          }
        </table>
      </div>
      @if (isEditing()) {
        <div class="mt-2 flex justify-start">
          <button
            data-testid="add-line"
            type="button"
            variant="outline"
            size="sm"
            hlmBtn
            (click)="lineAdd.emit()"
          >
            <ng-icon name="lucidePlus" />
            {{ t('business-partner-portal.purchase-invoice-header.AddLine') }}
          </button>
        </div>
      }
    </ng-container>
  `,
})
export class PurchaseInvoiceLinesGrid {
  // inputs
  /** The `positions` field of the invoice form. */
  readonly positions = input<FieldTree<ReviewPositionModel[]> | null>(null);
  readonly mode = input<'view' | 'edit'>('view');
  /** What the last preview derived: the taxes of each line and the warnings. */
  readonly view = input<PurchaseInvoiceReviewView | null>(null);
  readonly taxOptions = input<MultipleSearchSelectOption[]>([]);
  /** Names of the catalog taxes by id: a stored catalog tax carries no label of its own. */
  readonly taxNames = input<Record<string, string>>({});
  readonly lineGroups = input<ReadonlyArray<CustomFieldCaptureGroup>>([]);

  // outputs
  readonly lineAdd = output<void>();
  readonly lineRemove = output<string>();
  readonly lineMove = output<LineMove>();
  readonly taxesChange = output<LineTaxesChange>();
  readonly unmatchedTaxRemove = output<UnmatchedTaxRemoval>();

  // signals
  protected readonly expanded = signal<ReadonlySet<string>>(new Set());
  protected readonly isEditing = computed(() => this.mode() === 'edit');
  protected readonly hasCustomFields = computed(() =>
    this.lineGroups().some((group) => group.definitions.length > 0),
  );

  protected readonly lineDefinitionIds = computed(() =>
    this.lineGroups().flatMap((group) => group.definitions.map(({ definitionId }) => definitionId)),
  );

  /**
   * What the lines ask for: the quantity and unit price columns when a line has a quantity other
   * than 1 or a discount, the discount columns when a line has a discount.
   */
  private readonly detected = computed(() => detectLineColumns(this.positions()?.().value() ?? []));

  /** While a line has a discount neither group can be hidden. */
  protected readonly hasDiscount = computed(() => this.detected().discount);

  /** While a line has a quantity other than 1 the quantity and unit price columns cannot be hidden. */
  protected readonly hasNonUnitQuantity = computed(() =>
    (this.positions()?.().value() ?? []).some(({ quantity }) => quantity !== 1),
  );

  /** Why the options are locked; the discount lock wins because it locks both switches. */
  protected readonly lockReasonKey = computed(() => {
    if (this.hasDiscount()) return 'ColumnsLockedByDiscount';

    return this.hasNonUnitQuantity() ? 'ColumnsLockedByQuantity' : null;
  });

  /**
   * The person's choice from the options control (null: follow the invoice). Local on purpose: it
   * is not persisted.
   */
  protected readonly quantityPriceOverride = signal<boolean | null>(null);
  protected readonly discountOverride = signal<boolean | null>(null);

  // Once the invoice asks for a group it stays asked: editing the only line that justified a
  // column back to its neutral value (quantity 2 -> 1) must not remove the input being typed in.
  private readonly quantityPriceAsked = linkedSignal<boolean, boolean>({
    source: () => this.detected().quantityPrice,
    computation: (asked, previous) => asked || (previous?.value ?? false),
  });
  private readonly discountAsked = linkedSignal<boolean, boolean>({
    source: () => this.detected().discount,
    computation: (asked, previous) => asked || (previous?.value ?? false),
  });

  // The asked signals are read before the `||`: a linkedSignal only records a value when it is
  // read, so a short-circuit while a lock holds would lose the sticky `true`.
  protected readonly showQuantityPrice = computed(() => {
    const asked = this.quantityPriceAsked();

    return (
      this.hasDiscount() || this.hasNonUnitQuantity() || (this.quantityPriceOverride() ?? asked)
    );
  });
  protected readonly showDiscount = computed(() => {
    const asked = this.discountAsked();

    return this.hasDiscount() || (this.discountOverride() ?? asked);
  });

  /** Description, taxes and amount, plus the optional, handle, toggle and delete columns shown. */
  protected readonly columnCount = computed(
    () =>
      3 +
      (this.showQuantityPrice() ? 2 : 0) +
      (this.showDiscount() ? 2 : 0) +
      (this.isEditing() ? 2 : 0) +
      (this.hasCustomFields() ? 1 : 0),
  );

  /** One row per cause of the line-tax warnings, so a repeated cause is not written on every line. */
  protected readonly warningCauses = computed(() => {
    const lines = this.positions()?.().value() ?? [];

    return groupLineTaxWarningCauses(
      lines.map((line) => ({ id: line.id, taxes: this.taxesOf(line) })),
      this.view()?.warnings.positionTaxes ?? {},
      this.taxNames(),
    );
  });

  protected readonly amountText = formatAmount;

  protected catalogTaxIds(position: ReviewPositionModel): string[] {
    return position.taxes.flatMap(({ taxId }) => (taxId === null ? [] : [taxId]));
  }

  /** The catalog name when the tax has one, else the stored label, then the percentage alone. */
  protected taxText(tax: ReviewTaxModel | ReviewViewTax): string {
    return lineTaxText(tax, this.taxNames());
  }

  /** The taxes as the last preview derived them; the loaded ones until a preview answers. */
  protected taxesOf(position: ReviewPositionModel): (ReviewTaxModel | ReviewViewTax)[] {
    const derived = this.view()?.positions.find(({ id }) => id === position.id);

    return (derived?.taxes ?? position.taxes).map((tax) => ({
      ...tax,
      taxId: tax.taxId ?? null,
    }));
  }

  protected warningText(
    warning: PurchaseInvoiceReviewWarning,
    t: (key: string, params?: Record<string, unknown>) => string,
  ): string {
    return reviewWarningText(warning, t);
  }

  protected causeText(
    code: string,
    t: (key: string, params?: Record<string, unknown>) => string,
  ): string {
    return lineTaxWarningCauseText(code, t);
  }

  protected warningsOf(taxRowId: string) {
    return this.view()?.warnings.positionTaxes[taxRowId] ?? [];
  }

  /** The reasons of a line tax's warnings as one sentence list; empty when it has none. */
  protected taxWarningReason(
    taxRowId: string,
    t: (key: string, params?: Record<string, unknown>) => string,
  ): string {
    return this.warningsOf(taxRowId)
      .map((warning) => this.warningText(warning, t))
      .join(' ');
  }

  protected linesText(
    count: number,
    t: (key: string, params?: Record<string, unknown>) => string,
  ): string {
    const key = count === 1 ? 'LineTaxWarningLinesOne' : 'LineTaxWarningLinesMany';

    return t(`business-partner-portal.purchase-invoice-header.${key}`, { count });
  }

  /**
   * How many of the line's custom fields hold a value, counting only the definitions the grid
   * shows. Empty means null, undefined, a blank string or an empty array; 0 and false are values.
   */
  protected filledCustomFields(position: ReviewPositionModel): number {
    return this.lineDefinitionIds().filter(
      (definitionId) =>
        !isCustomFieldValueMissing(position.customFieldValues[definitionId] ?? null),
    ).length;
  }

  /** The person typed in a discount figure: the other one becomes what the server derives. */
  protected writeDiscount(source: FieldTree<DiscountSource>, written: DiscountSource): void {
    source().value.set(written);
  }

  /**
   * The amount typed while quantity and unit price are hidden is the unit price (already bound by
   * the form field) of a line with quantity 1 and no discount; the server derives the amount.
   */
  protected writeTypedAmount(row: FieldTree<ReviewPositionModel>): void {
    row.quantity().value.set(1);
    row.discountPercent().value.set(0);
    row.discountAmount().value.set(0);
    row.discountSource().value.set('percent');
  }

  protected toggleCustomFields(positionId: string): void {
    this.expanded.update((open) => {
      const next = new Set(open);
      if (!next.delete(positionId)) next.add(positionId);

      return next;
    });
  }

  protected onDrop(event: CdkDragDrop<unknown>): void {
    if (event.previousIndex !== event.currentIndex) {
      this.lineMove.emit({ previousIndex: event.previousIndex, currentIndex: event.currentIndex });
    }
  }

  protected shift(event: Event, index: number, step: -1 | 1, length: number): void {
    // The arrows must not scroll the page while they move the row.
    event.preventDefault();

    const target = index + step;
    if (target >= 0 && target < length) {
      this.lineMove.emit({ previousIndex: index, currentIndex: target });
    }
  }
}
