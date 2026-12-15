import {
  EnvironmentProviders,
  inject,
  isDevMode,
  provideAppInitializer,
  Provider,
} from '@angular/core';
import { provideTransloco, TranslocoService } from '@jsverse/transloco';
import { environment } from 'environments/environment';
import { lastValueFrom } from 'rxjs';
import { BundledTranslocoLoader } from './bundled-transloco-loader';
import { resolveInitialLang } from './resolve-initial-lang';

export function provideLang(): (EnvironmentProviders | Provider)[] {
  const { fallback, langs } = environment.lang;
  const initialLang = resolveInitialLang(navigator.language, langs, fallback);

  return [
    provideTransloco({
      config: {
        availableLangs: [...langs],
        defaultLang: initialLang,
        fallbackLang: fallback,
        reRenderOnLangChange: true,
        prodMode: !isDevMode(),
      },
      loader: BundledTranslocoLoader,
    }),
    // Loaded before the first navigation, so no page renders untranslated keys
    provideAppInitializer(() => {
      const transloco = inject(TranslocoService);
      return lastValueFrom(transloco.load(transloco.getDefaultLang()));
    }),
  ];
}
