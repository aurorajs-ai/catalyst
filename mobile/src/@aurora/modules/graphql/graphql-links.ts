import { ApolloLink } from '@apollo/client/core';
import { CombinedGraphQLErrors, ServerError, ServerParseError } from '@apollo/client/errors';
import { SetContextLink } from '@apollo/client/link/context';
import { ErrorLink } from '@apollo/client/link/error';
import { extractGraphqlErrorTranslations } from '@aurorajs.dev/core-front';

export interface AuroraGraphqlLinksDeps {
  /** The terminating link: the HTTP transport. */
  httpLink: ApolloLink;
  /** Adds the credential and repeats a request once after a renewal; see `createAuthenticationLink`. */
  authenticationLink: ApolloLink;
  translate: (key: string, params?: Record<string, unknown>) => string;
  showMessage: (message: string) => void;
}

/**
 * Chain: [errorLink, authenticationLink, timezoneLink, httpLink]. The authentication link sits
 * between the error link and the transport so that a request it repeats runs again through the
 * links after it, and so that the error link only sees the final outcome: a request that the
 * renewal recovers shows no message.
 *
 * Neither error path retries, navigates or resets anything: the operation fails to its caller,
 * who keeps the entered data and decides whether to retry. A caller that shows the failure itself
 * passes `context: { handledByCaller: true }` and no message appears here.
 */
export const createAuroraGraphqlLinks = ({
  httpLink,
  authenticationLink,
  translate,
  showMessage,
}: AuroraGraphqlLinksDeps): ApolloLink => {
  const timezoneLink = new SetContextLink((previousContext) => ({
    headers: {
      ...(previousContext['headers'] as Record<string, string> | undefined),
      'X-Timezone': Intl.DateTimeFormat().resolvedOptions().timeZone,
    },
  }));

  const errorLink = new ErrorLink(({ error, operation }) => {
    // The caller keeps the failure on screen with its own message, next to the data it kept
    if (operation.getContext()['handledByCaller']) return;
    if (CombinedGraphQLErrors.is(error)) {
      for (const translated of extractGraphqlErrorTranslations(error.errors, translate)) {
        showMessage(translated.message);
      }
      return;
    }
    const serverAnswered = ServerError.is(error) || ServerParseError.is(error);
    showMessage(translate(serverAnswered ? 'SomethingWentWrong' : 'NetworkError'));
  });

  return ApolloLink.from([errorLink, authenticationLink, timezoneLink, httpLink]);
};
