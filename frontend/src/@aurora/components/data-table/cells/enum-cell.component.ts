import { Component, computed, inject, input } from '@angular/core';
import { TranslocoService } from '@jsverse/transloco';
import { type CellContext, injectFlexRenderContext } from '@tanstack/angular-table';
import { deriveLanguageLoadedSignal, resolveEnumLabel } from '../../../lib/resolve-enum-label';

@Component({
  selector: 'au-enum-cell',
  template: `
    {{ label() }}
  `,
})
export class EnumCell<T = unknown> {
  readonly prefix = input.required<string>();

  private readonly translator = inject(TranslocoService);
  private readonly context = injectFlexRenderContext<CellContext<T, string | null | undefined>>();
  private readonly languageLoaded = deriveLanguageLoadedSignal(this.translator, this.prefix);

  protected readonly label = computed(() => {
    this.languageLoaded(); // reactive dependency: recompute once the active scope's language (re)loads
    return resolveEnumLabel(this.translator, this.prefix(), this.context.getValue());
  });
}
