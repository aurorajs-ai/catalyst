import { Component, input } from '@angular/core';
import { provideTranslocoScope, TranslocoDirective } from '@jsverse/transloco';
import { type BillerInvoiceLine } from '@src/src/app/aurora.types';

/**
 * The invoice's lines, read-only. Nobody writes an invoice line by hand from this screen: the
 * billing cycle produces them, and the API write path stays open for that cycle — only the UI
 * control is retired here (T-98). A line means nothing outside its invoice, so it has no list or
 * detail of its own in the menu; it is embedded here, in the invoice it belongs to.
 */
@Component({
  selector: 'au-invoice-lines',
  imports: [TranslocoDirective],
  providers: [provideTranslocoScope('biller')],
  host: { class: 'block' },
  template: `
    <div
      *transloco="let t; scope: 'biller'"
      class="space-y-3"
    >
      <h3 class="text-base font-semibold">{{ t('biller.invoice.Lines') }}</h3>

      @if (lines().length === 0) {
        <p
          data-testid="invoice-lines-empty"
          class="text-muted-foreground text-sm"
        >
          {{ t('biller.invoice.NoLinesFound') }}
        </p>
      } @else {
        <div class="overflow-x-auto rounded-md border">
          <table class="w-full text-sm">
            <thead>
              <tr class="border-b text-left">
                <th class="p-2 font-medium">{{ t('biller.invoice-line.Concept') }}</th>
                <th class="p-2 font-medium">{{ t('biller.invoice-line.Device') }}</th>
                <th class="p-2 font-medium">{{ t('biller.invoice-line.DeviceCount') }}</th>
                <th class="p-2 font-medium">{{ t('biller.invoice-line.Quantity') }}</th>
                <th class="p-2 font-medium">{{ t('biller.invoice-line.NetAmount') }}</th>
                <th class="p-2 font-medium">{{ t('biller.invoice-line.TaxRate') }}</th>
                <th class="p-2 font-medium">{{ t('biller.invoice-line.GrossAmount') }}</th>
                <th class="p-2 font-medium">{{ t('biller.invoice-line.SourceRef') }}</th>
                <th class="p-2 font-medium">{{ t('biller.invoice-line.Sort') }}</th>
              </tr>
            </thead>
            <tbody>
              @for (line of lines(); track line.id) {
                <tr
                  data-testid="invoice-line-row"
                  class="border-b last:border-0"
                >
                  <td class="p-2">{{ line.concept }}</td>
                  <td class="p-2">{{ line.device?.code }}</td>
                  <td class="p-2">{{ line.deviceCount }}</td>
                  <td class="p-2">{{ line.quantity }}</td>
                  <td class="p-2">{{ line.netAmount }}</td>
                  <td class="p-2">{{ line.taxRate }}</td>
                  <td class="p-2">{{ line.grossAmount }}</td>
                  <td class="p-2">{{ line.sourceRef }}</td>
                  <td class="p-2">{{ line.sort }}</td>
                </tr>
              }
            </tbody>
          </table>
        </div>
      }
    </div>
  `,
})
export class InvoiceLinesComponent {
  readonly lines = input.required<BillerInvoiceLine[]>();
}
