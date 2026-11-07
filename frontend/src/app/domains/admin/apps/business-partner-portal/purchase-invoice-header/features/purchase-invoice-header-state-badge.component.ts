import { Component, computed, inject, input } from '@angular/core';
import { toSignal } from '@angular/core/rxjs-interop';
import { resolveI18nValue } from '@aurora/lib';
import { TranslocoService } from '@jsverse/transloco';

/**
 * Current state of an invoice: a dot in the color the state declares, then its name in the active
 * language (the badge resolves the per-locale map itself, so it follows a language switch). The color is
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
  readonly nameI18n = input<Record<string, string> | null | undefined>(null);
  readonly translatedLocales = input<string[] | null | undefined>(null);
  readonly color = input<string | null | undefined>(null);

  private readonly transloco = inject(TranslocoService);
  private readonly activeLang = toSignal(this.transloco.langChanges$, {
    initialValue: this.transloco.getActiveLang(),
  });

  protected readonly name = computed(() =>
    resolveI18nValue(this.nameI18n(), this.activeLang(), this.translatedLocales()),
  );
}
