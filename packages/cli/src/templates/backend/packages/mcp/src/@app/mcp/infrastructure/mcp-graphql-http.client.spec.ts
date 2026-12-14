import type { AudienceConfinementService } from '@aurora/modules/authentication/index.js';
import { ConfigService } from '@nestjs/config';
import { McpGraphqlHttpClient } from './mcp-graphql-http.client.js';

const configWith = (port: string | undefined) =>
  ({ get: (key: string) => (key === 'APP_PORT' ? port : undefined) }) as unknown as ConfigService;

const SECRET = 'a'.repeat(64);
const confinement = {
  internalCallHeader: { name: 'x-aurora-internal-call', value: SECRET },
} as unknown as AudienceConfinementService;

describe('McpGraphqlHttpClient', () => {
  const realFetch = globalThis.fetch;
  const fetchStub = vi.fn();

  beforeEach(() => {
    fetchStub.mockReset();
    vi.stubGlobal('fetch', fetchStub);
  });
  afterEach(() => {
    vi.stubGlobal('fetch', realFetch);
  });

  it('posts the operation to this backend loopback GraphQL endpoint with the caller header', async () => {
    fetchStub.mockResolvedValue(new Response(JSON.stringify({ data: { ok: 1 } })));
    const client = new McpGraphqlHttpClient(configWith('9123'), confinement);

    const result = await client.execute({
      query: 'query { x }',
      variables: { a: 1 },
      authorization: 'Bearer caller',
    });

    expect(result).toEqual({ data: { ok: 1 } });
    const [url, init] = fetchStub.mock.calls[0] as [string, RequestInit];
    expect(url).toBe('http://127.0.0.1:9123/graphql');
    expect(init.method).toBe('POST');
    expect(init.headers).toMatchObject({
      authorization: 'Bearer caller',
      'content-type': 'application/json',
    });
    expect(JSON.parse(init.body as string)).toEqual({ query: 'query { x }', variables: { a: 1 } });
  });

  it('sends the per-process internal secret in its header, and only there', async () => {
    fetchStub.mockResolvedValue(new Response('{"data":{}}'));

    await new McpGraphqlHttpClient(configWith('1'), confinement).execute({
      query: 'q',
      variables: {},
      authorization: 'Bearer c',
    });

    const [, init] = fetchStub.mock.calls[0] as [string, RequestInit];
    expect((init.headers as Record<string, string>)['x-aurora-internal-call']).toBe(SECRET);
    expect(init.body).not.toContain(SECRET);
  });

  it('listens where main.ts listens when APP_PORT is not set', async () => {
    fetchStub.mockResolvedValue(new Response('{"data":{}}'));

    await new McpGraphqlHttpClient(configWith(undefined), confinement).execute({
      query: 'q',
      variables: {},
      authorization: 'Bearer c',
    });

    expect(fetchStub.mock.calls[0][0]).toBe('http://127.0.0.1:3000/graphql');
  });

  it('returns the GraphQL errors of a non-2xx answer instead of throwing', async () => {
    fetchStub.mockResolvedValue(
      new Response(JSON.stringify({ errors: [{ message: 'Bad query' }] }), { status: 400 }),
    );

    const result = await new McpGraphqlHttpClient(configWith('1'), confinement).execute({
      query: 'q',
      variables: {},
      authorization: 'Bearer c',
    });

    expect(result.errors).toEqual([{ message: 'Bad query' }]);
  });

  it('throws when the answer is not a GraphQL response', async () => {
    fetchStub.mockResolvedValue(new Response('<html>nope</html>', { status: 502 }));

    await expect(
      new McpGraphqlHttpClient(configWith('1'), confinement).execute({
        query: 'q',
        variables: {},
        authorization: 'Bearer c',
      }),
    ).rejects.toThrow();
  });
});
