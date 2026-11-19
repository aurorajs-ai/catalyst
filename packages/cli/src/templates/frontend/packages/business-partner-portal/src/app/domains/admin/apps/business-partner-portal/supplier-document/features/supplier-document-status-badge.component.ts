import { Component, computed, inject, input, signal } from '@angular/core';
import { deriveLanguageLoadedSignal, resolveEnumLabel, resolveStatusColor } from '@aurora';
import { TranslocoService } from '@jsverse/transloco';
import {
  SUPPLIER_DOCUMENT_STATUS_COLORS,
  SUPPLIER_DOCUMENT_STATUS_DOT_CLASSES,
  SUPPLIER_DOCUMENT_STATUS_I18N_PREFIX,
} from '../supplier-document.status';

/**
 * Status of a supplier document: a dot in the color its state maps to, then the translated name.
 * Same look as the purchase-invoice state badge; here the color comes from a code map because
 * `status` is a fixed enum.
 */
@Component({
  selector: 'au-supplier-document-status-badge',
  template: `
    @if (label(); as statusLabel) {
      <span class="inline-flex items-center gap-2">
        <span
          data-testid="status-dot"
          aria-hidden="true"
          class="size-2.5 shrink-0 rounded-full"
          [class]="dotClass()"
        ></span>
        <span>{{ statusLabel }}</span>
      </span>
    }
  `,
})
export class SupplierDocumentStatusBadge {
  readonly status = input<string | null | undefined>(null);

  private readonly transloco = inject(TranslocoService);
  private readonly languageLoaded = deriveLanguageLoadedSignal(
    this.transloco,
    signal(SUPPLIER_DOCUMENT_STATUS_I18N_PREFIX).asReadonly(),
  );

  protected readonly label = computed(() => {
    this.languageLoaded(); // recompute once the scope's language (re)loads
    return resolveEnumLabel(this.transloco, SUPPLIER_DOCUMENT_STATUS_I18N_PREFIX, this.status());
  });

  protected readonly dotClass = computed(
    () =>
      SUPPLIER_DOCUMENT_STATUS_DOT_CLASSES[
        resolveStatusColor(SUPPLIER_DOCUMENT_STATUS_COLORS, this.status())
      ],
  );
}
