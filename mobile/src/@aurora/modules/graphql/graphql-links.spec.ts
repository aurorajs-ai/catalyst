import { ApolloClient, ApolloLink, gql, InMemoryCache } from '@apollo/client/core';
import { ServerError } from '@apollo/client/errors';
import { Observable } from 'rxjs';
import { createAuroraGraphqlLinks } from './graphql-links';

const QUERY = gql`
  query Sample {
    sample
  }
`;

const TRANSLATIONS: Record<string, string> = {
  NetworkError: 'No connection',
  SomethingWentWrong: 'Something went wrong',
};

interface Harness {
  client: ApolloClient;
  messages: string[];
  sentHeaders: Array<Record<string, string>>;
}

/** The terminating link stands in for the HTTP transport. */
function createHarness(transport: (attempt: number) => ApolloLink.Result | Error): Harness {
  const messages: string[] = [];
  const sentHeaders: Array<Record<string, string>> = [];
  let attempt = 0;

  const httpLink = new ApolloLink(
    (operation) =>
      new Observable((subscriber) => {
        sentHeaders.push(operation.getContext()['headers'] as Record<string, string>);
        const outcome = transport(++attempt);
        if (outcome instanceof Error) subscriber.error(outcome);
        else {
          subscriber.next(outcome);
          subscriber.complete();
        }
      }),
  );

  const link = createAuroraGraphqlLinks({
    httpLink,
    authenticationLink: new ApolloLink((operation, forward) => forward(operation)),
    translate: (key) => TRANSLATIONS[key] ?? key,
    showMessage: (message) => messages.push(message),
  });

  return {
    client: new ApolloClient({
      link,
      cache: new InMemoryCache(),
      defaultOptions: { query: { errorPolicy: 'all' }, watchQuery: { errorPolicy: 'ignore' } },
    }),
    messages,
    sentHeaders,
  };
}

describe('createAuroraGraphqlLinks', () => {
  it('sends the time zone of the device in X-Timezone', async () => {
    const { client, sentHeaders } = createHarness(() => ({ data: { sample: 'ok' } }));

    await client.query({ query: QUERY, fetchPolicy: 'no-cache' });

    expect(sentHeaders[0]['X-Timezone']).toBe(Intl.DateTimeFormat().resolvedOptions().timeZone);
  });

  it('shows the translated message of an API error and hands the errors to the caller', async () => {
    const { client, messages } = createHarness(() => ({
      data: null,
      errors: [
        {
          message: 'Internal server error',
          extensions: { originalError: { statusCode: 400, message: 'Quantity must be positive' } },
        },
      ],
    }));

    const result = await client.query({
      query: QUERY,
      fetchPolicy: 'no-cache',
      errorPolicy: 'all',
    });

    expect(messages).toEqual(['Quantity must be positive']);
    expect(result.error).toBeDefined();
  });

  it('shows the generic message for an API error without originalError', async () => {
    const { client, messages } = createHarness(() => ({
      data: null,
      errors: [{ message: 'Cannot return null for non-nullable field' }],
    }));

    await client.query({ query: QUERY, fetchPolicy: 'no-cache', errorPolicy: 'all' });

    expect(messages).toEqual(['Something went wrong']);
  });

  it('does not blame the connection when the server answers with an HTTP error', async () => {
    const { client, messages } = createHarness(
      () =>
        new ServerError('Bad gateway', {
          response: new Response(null, { status: 502 }),
          bodyText: '',
        }),
    );

    await client.query({ query: QUERY, fetchPolicy: 'no-cache' });

    expect(messages).toEqual(['Something went wrong']);
  });

  it('shows a clear message when the connection is lost and reports the error, so the caller can retry', async () => {
    const { client, messages } = createHarness((attempt) =>
      attempt === 1 ? new TypeError('Failed to fetch') : { data: { sample: 'ok' } },
    );

    const failed = await client.query({ query: QUERY, fetchPolicy: 'no-cache' });
    expect(failed.error).toBeDefined();
    expect(messages).toEqual(['No connection']);

    const retry = await client.query({ query: QUERY, fetchPolicy: 'no-cache' });
    expect(retry.data).toEqual({ sample: 'ok' });
    expect(messages).toEqual(['No connection']);
  });

  it('shows no message for an operation whose caller explains the failure itself', async () => {
    const { client, messages } = createHarness(() => ({
      data: null,
      errors: [
        {
          message: 'Bad Request',
          extensions: { originalError: { statusCode: 400, message: 'Not allowed' } },
        },
      ],
    }));

    const result = await client.query({
      query: QUERY,
      fetchPolicy: 'no-cache',
      errorPolicy: 'all',
      context: { handledByCaller: true },
    });

    expect(messages).toEqual([]);
    expect(result.error).toBeDefined();
  });

  it('shows no message for a lost connection either, when the caller handles it', async () => {
    const { client, messages } = createHarness(() => new TypeError('Failed to fetch'));

    const result = await client.query({
      query: QUERY,
      fetchPolicy: 'no-cache',
      context: { handledByCaller: true },
    });

    expect(messages).toEqual([]);
    expect(result.error).toBeDefined();
  });
});
