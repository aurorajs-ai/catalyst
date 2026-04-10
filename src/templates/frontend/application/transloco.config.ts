import { TranslocoGlobalConfig } from '@jsverse/transloco-utils';

export const availableLangs = ['en', 'es'] as const;

const config: TranslocoGlobalConfig = {
  rootTranslationsPath: 'public/i18n/',
  langs: [...availableLangs],
  keysManager: {},
};

export default config;
