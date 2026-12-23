import { inject } from '@angular/core';
import { TranslocoService } from '@jsverse/transloco';

/** Figures in the number format of the active language. */
export function injectAgentNumberFormat() {
  const transloco = inject(TranslocoService);

  return (value: number) => new Intl.NumberFormat(transloco.getActiveLang()).format(value);
}
