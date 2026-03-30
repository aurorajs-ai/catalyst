import type { EnvironmentProviders, Provider } from '@angular/core';
import { provideApollo, provideApolloErrorTranslations } from '@aurora';

export const provideAurora = (): Array<Provider | EnvironmentProviders> => [
  ...provideApollo(),
  ...provideApolloErrorTranslations(),
];
