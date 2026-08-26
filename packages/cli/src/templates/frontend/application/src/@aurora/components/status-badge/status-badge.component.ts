import { Component, computed, inject, input } from '@angular/core';
import { TranslocoService } from '@jsverse/transloco';
import { HlmBadgeImports } from '@spartan-ng/helm/badge';
import { deriveLanguageLoadedSignal, resolveEnumLabel } from '../../lib/resolve-enum-label';
import {
  resolveStatusColor,
  STATUS_COLOR_CLASSES,
  type StatusColorMap,
} from './status-badge.types';

/**
 * Colored pill for an enum value — status, type, severity, any small closed set.
 *
 * The split is deliberate: this component owns the mechanism (translate the value, paint the
 * color token, degrade gracefully), while the consuming module owns the policy through `colors`.
 *
 * For a TanStack table column, use `StatusBadgeCell` instead — it feeds this component from the
 * cell context.
 *
 * @example
 * <au-status-badge
 *   [status]="order.status"
 *   [colors]="PRODUCTION_ORDER_HEADER_STATUS_COLORS"
 *   prefix="production-planning.production-order-header.Status"
 * />
 */
@Component({
  selector: 'au-status-badge',
  imports: [HlmBadgeImports],
  host: { class: 'inline-flex' },
  template: `
    @if (label()) {
      <span
        [class]="colorClasses()"
        hlmBadge
      >
        {{ label() }}
      </span>
    } @else {
      <span class="text-muted-foreground">{{ empty() }}</span>
    }
  `,
})
export class StatusBadge {
  readonly status = input<string | null | undefined>(null);
  readonly colors = input.required<StatusColorMap>();
  /** i18n prefix of the enum, e.g. `'production-planning.production-order-header.Status'`. */
  readonly prefix = input.required<string>();
  /** Rendered when there is no status. */
  readonly empty = input('—');

  private readonly translator = inject(TranslocoService);
  private readonly languageLoaded = deriveLanguageLoadedSignal(this.translator, this.prefix);

  protected readonly label = computed(() => {
    this.languageLoaded(); // reactive dependency: recompute once the active scope's language (re)loads
    return resolveEnumLabel(this.translator, this.prefix(), this.status());
  });

  protected readonly colorClasses = computed(
    () => STATUS_COLOR_CLASSES[resolveStatusColor(this.colors(), this.status())],
  );
}
