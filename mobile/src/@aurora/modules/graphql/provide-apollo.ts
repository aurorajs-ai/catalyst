import { EnvironmentProviders, inject, Provider } from '@angular/core';
import { ApolloClient, ApolloLink, InMemoryCache } from '@apollo/client/core';
import { ToastController } from '@ionic/angular';
import { TranslocoService } from '@jsverse/transloco';
import { provideApollo as provideApolloLibrary } from 'apollo-angular';
import { environment } from 'environments/environment';
import { AuthenticationService } from '../authentication/authentication.service';
// @ts-expect-error the package ships plain ESM without type declarations
import UploadHttpLink from 'apollo-upload-client/UploadHttpLink.mjs';
import { createAuthenticationLink } from './authentication-link';
import { createAuroraGraphqlLinks } from './graphql-links';

const TOAST_DURATION_MS = 4000;

export const provideApollo = (): (Provider | EnvironmentProviders)[] => [
  provideApolloLibrary((): ApolloClient.Options => {
    const transloco = inject(TranslocoService);
    const toasts = inject(ToastController);
    const authentication = inject(AuthenticationService);

    const link = createAuroraGraphqlLinks({
      // Carries a file as multipart when the variables hold one, plain JSON otherwise
      httpLink: new UploadHttpLink({ uri: environment.api.graphql }) as ApolloLink,
      authenticationLink: createAuthenticationLink({
        accessToken: () => authentication.accessToken(),
        renew: () => authentication.renew(),
      }),
      translate: (key, params) => transloco.translate(key, params),
      showMessage: (message) => {
        void toasts
          .create({ message, duration: TOAST_DURATION_MS, color: 'danger', position: 'bottom' })
          .then((toast) => toast.present());
      },
    });

    return {
      link,
      cache: new InMemoryCache(),
      defaultOptions: {
        watchQuery: { fetchPolicy: 'no-cache', errorPolicy: 'ignore' },
        query: { fetchPolicy: 'no-cache', errorPolicy: 'all' },
      },
    };
  }),
];
