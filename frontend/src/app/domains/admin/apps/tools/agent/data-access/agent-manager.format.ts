import { inject } from '@angular/core';
import { TranslocoService } from '@jsverse/transloco';
import { readAgentApiError } from './agent-manager.derive';

/** The text of a refusal of the API in the active language, with the values it sends. */
export function injectAgentErrorText() {
  const transloco = inject(TranslocoService);

  return (error: unknown) => {
    const { translation, params, message } = readAgentApiError(error);

    return translation ? transloco.translate<string>(translation, params) : message;
  };
}

/** Figures in the number format of the active language. */
export function injectAgentNumberFormat() {
  const transloco = inject(TranslocoService);

  return (value: number) => new Intl.NumberFormat(transloco.getActiveLang()).format(value);
}
