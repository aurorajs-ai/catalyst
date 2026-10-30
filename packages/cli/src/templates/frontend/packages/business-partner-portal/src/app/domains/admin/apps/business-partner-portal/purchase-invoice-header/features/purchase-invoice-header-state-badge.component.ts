import { Component, input } from '@angular/core';

/**
 * Current state of an invoice: a dot in the color the state declares, then its name. The color is
 * client data (a hex set on the state), so it is applied inline: no token or Tailwind class can
 * name an arbitrary value, and `StatusBadge` only paints a closed set of enum colors.
 */
@Component({
  selector: 'au-purchase-invoice-header-state-badge',
  template: `
    @if (name(); as stateName) {
      <span class="inline-flex items-center gap-2">
        <span
          data-testid="state-dot"
          aria-hidden="true"
          class="bg-muted-foreground size-2.5 shrink-0 rounded-full"
          [style.background-color]="color()"
        ></span>
        <span>{{ stateName }}</span>
      </span>
    }
  `,
})
export class PurchaseInvoiceHeaderStateBadge {
  readonly name = input<string | null | undefined>(null);
  readonly color = input<string | null | undefined>(null);
}
