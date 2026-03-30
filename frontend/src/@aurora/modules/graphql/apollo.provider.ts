import type { EnvironmentProviders, Provider } from '@angular/core';
import { TRANSLOCO_SCOPE } from '@jsverse/transloco';
import { provideApollo as provideApolloLibrary } from 'apollo-angular';

import { apolloFactory } from './apollo.factory';

export const provideApollo = (): Array<Provider | EnvironmentProviders> => [
  provideApolloLibrary(() => apolloFactory()),
];

export const provideApolloErrorTranslations = (): Array<Provider | EnvironmentProviders> => [
  {
    provide: TRANSLOCO_SCOPE,
    useValue: 'error',
    multi: true,
  },
];
