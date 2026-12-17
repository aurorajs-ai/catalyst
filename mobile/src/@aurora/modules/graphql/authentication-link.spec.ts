import { ApolloClient, ApolloLink, gql, InMemoryCache } from '@apollo/client/core';
import { Observable } from 'rxjs';
import type { RenewalOutcome } from '../authentication/authentication.service';
import { createAuthenticationLink } from './authentication-link';
import { createAuroraGraphqlLinks } from './graphql-links';

const QUERY = gql`
  query Sample {
    sample
  }
`;

const expired = {
  errors: [
    {
      message: 'Unauthorized',
      extensions: { originalError: { statusCode: 401, error: 'invalid_token' } },
    },
  ],
};

function createHarness(options: {
  renew: () => Promise<RenewalOutcome>;
  tokenAfterRenewal?: string;
}) {
  let token = 'old';
  const messages: string[] = [];
  const sent: Array<{ authorization: string | undefined }> = [];

  const httpLink = new ApolloLink(
    (operation) =>
      new Observable((subscriber) => {
        const headers = operation.getContext()['headers'] as Record<string, string> | undefined;
        sent.push({ authorization: headers?.['Authorization'] });
        subscriber.next(
          headers?.['Authorization'] === 'Bearer new'
            ? ({ data: { sample: 'ok' } } as ApolloLink.Result)
            : (expired as ApolloLink.Result),
        );
        subscriber.complete();
      }),
  );

  const renew = vi.fn(async () => {
    const outcome = await options.renew();
    if (outcome === 'renewed') token = options.tokenAfterRenewal ?? 'new';
    return outcome;
  });

  const client = new ApolloClient({
    link: createAuroraGraphqlLinks({
      httpLink,
      authenticationLink: createAuthenticationLink({ accessToken: () => token, renew }),
      translate: (key) => key,
      showMessage: (message) => messages.push(message),
    }),
    cache: new InMemoryCache(),
    defaultOptions: {
      query: { errorPolicy: 'all', fetchPolicy: 'no-cache' },
      watchQuery: { errorPolicy: 'ignore', fetchPolicy: 'no-cache' },
    },
  });
  return { client, renew, messages, sent };
}

describe('the authentication link', () => {
  it('sends the access token as a bearer credential', async () => {
    const { client, sent } = createHarness({ renew: async () => 'renewed' });
    await client.query({ query: QUERY });

    expect(sent[0].authorization).toBe('Bearer old');
  });

  it('renews, repeats the request once and shows no message when the renewal recovers it', async () => {
    const { client, renew, messages, sent } = createHarness({ renew: async () => 'renewed' });

    const result = await client.query({ query: QUERY });

    expect(result.data).toEqual({ sample: 'ok' });
    expect(renew).toHaveBeenCalledTimes(1);
    expect(sent.map((request) => request.authorization)).toEqual(['Bearer old', 'Bearer new']);
    expect(messages).toEqual([]);
  });

  it('completes every request that expired at the same time with a single renewal', async () => {
    let release!: () => void;
    const gate = new Promise<void>((resolve) => (release = resolve));
    let renewals = 0;
    // the shared flight lives in the service; the link only has to ask for it and wait for it
    let flight: Promise<RenewalOutcome> | null = null;
    const { client, messages } = createHarness({
      renew: () =>
        (flight ??= (async () => {
          renewals += 1;
          await gate;
          return 'renewed' as const;
        })()),
    });

    const all = Promise.all([
      client.query({ query: QUERY }),
      client.query({ query: QUERY }),
      client.query({ query: QUERY }),
    ]);
    release();
    const results = await all;

    expect(results.map((result) => result.data)).toEqual([
      { sample: 'ok' },
      { sample: 'ok' },
      { sample: 'ok' },
    ]);
    expect(renewals).toBe(1);
    expect(messages).toEqual([]);
  });

  it('does not repeat a request twice: a second expiry reaches the caller', async () => {
    const { client, renew, sent } = createHarness({
      renew: async () => 'renewed',
      tokenAfterRenewal: 'still-old',
    });

    const result = await client.query({ query: QUERY });

    expect(renew).toHaveBeenCalledTimes(1);
    expect(sent).toHaveLength(2);
    expect(result.error).toBeDefined();
  });

  it('shows the error of the request when the renewal is rejected', async () => {
    const { client, messages } = createHarness({ renew: async () => 'rejected' });

    const result = await client.query({ query: QUERY });

    expect(result.error).toBeDefined();
    expect(messages.length).toBeGreaterThan(0);
  });

  it('reports a connection failure, not a session error, when the renewal has no connection', async () => {
    const { client, messages } = createHarness({ renew: async () => 'unavailable' });

    await client.query({ query: QUERY });

    expect(messages).toEqual(['NetworkError']);
  });
});
