import type { FieldSchema } from '@aurorajs.dev/core-back';
import { Client } from '@modelcontextprotocol/sdk/client/index.js';
import { InMemoryTransport } from '@modelcontextprotocol/sdk/inMemory.js';
import type { McpGraphqlClient, McpModuleEntry } from '../domain/index.js';
import { createMcpServer } from './create-mcp-server.js';

const ROLE_SCHEMA: FieldSchema[] = [{ name: 'id', type: 'id', nullable: false }];
const ACCOUNT_SCHEMA: FieldSchema[] = [
  { name: 'id', type: 'id', nullable: false, description: 'Unique id.\n' },
  {
    name: 'type',
    type: 'enum',
    nullable: false,
    enumOptions: ['USER', 'SERVICE'],
    description: 'Kind of account.\n',
  },
  { name: 'email', type: 'varchar', nullable: true, description: 'Contact email.\n' },
  { name: 'secret', type: 'password', nullable: true, description: 'Hashed secret.\n' },
  { name: 'token', type: 'encrypted', nullable: true },
  { name: 'role', type: 'relation', cardinality: 'one', target: () => ROLE_SCHEMA },
  { name: 'tags', type: 'relation', cardinality: 'many', target: () => TAG_SCHEMA },
];
const TAG_SCHEMA: FieldSchema[] = [{ name: 'id', type: 'id', nullable: false }];

const REGISTRY = { IamAccount: ACCOUNT_SCHEMA, IamRole: ROLE_SCHEMA, IamTag: TAG_SCHEMA };
const ENTRIES: McpModuleEntry[] = [
  {
    aggregateName: 'IamAccount',
    description: 'Accounts that sign in.\n',
    id: 'iam/account',
    paginateOperation: 'iamPaginateAccounts',
    permission: 'iam.account.get',
  },
  {
    aggregateName: 'IamRole',
    description: 'Roles.\n',
    id: 'iam/role',
    paginateOperation: 'iamPaginateRoles',
    permission: 'iam.role.get',
  },
];

const AUTHORIZATION = 'Bearer caller-token';

async function connect(
  permissions: string[],
  graphql: McpGraphqlClient = { execute: vi.fn() },
): Promise<Client> {
  const server = createMcpServer({
    entries: ENTRIES,
    registry: REGISTRY,
    graphql,
    permissions,
    authorization: AUTHORIZATION,
  });
  const [clientTransport, serverTransport] = InMemoryTransport.createLinkedPair();
  const client = new Client({ name: 'spec', version: '0.0.0' });
  await Promise.all([server.connect(serverTransport), client.connect(clientTransport)]);
  return client;
}

const textOf = (result: Awaited<ReturnType<Client['callTool']>>): string =>
  (result.content as Array<{ text: string }>)[0].text;

describe('createMcpServer', () => {
  it('advertises exactly three tools, each titled and read-only', async () => {
    const client = await connect(['iam.account.get']);

    const { tools } = await client.listTools();

    expect(tools.map((tool) => tool.name).sort()).toEqual([
      'describe_resource',
      'list_resources',
      'query_resource',
    ]);
    for (const tool of tools) {
      expect(tool.title).toEqual(expect.any(String));
      expect(tool.annotations?.readOnlyHint).toBe(true);
    }
    expect((await client.listPrompts().catch(() => ({ prompts: [] }))).prompts).toEqual([]);
  });

  describe('list_resources', () => {
    it('lists only the declared modules whose read permission the account holds', async () => {
      const client = await connect(['iam.account.get', 'iam.tag.get']);

      const result = await client.callTool({ name: 'list_resources', arguments: {} });

      expect(JSON.parse(textOf(result))).toEqual([
        { id: 'iam/account', description: 'Accounts that sign in.' },
      ]);
    });
  });

  describe('describe_resource', () => {
    it('returns scalar properties with enum options and descriptions, omitting password and encrypted', async () => {
      const client = await connect(['iam.account.get']);

      const result = await client.callTool({
        name: 'describe_resource',
        arguments: { module: 'iam/account' },
      });
      const shape = JSON.parse(textOf(result));

      expect(shape.id).toBe('iam/account');
      expect(shape.description).toBe('Accounts that sign in.');
      expect(shape.properties).toEqual([
        { name: 'id', type: 'id', nullable: false, description: 'Unique id.' },
        {
          name: 'type',
          type: 'enum',
          nullable: false,
          enumOptions: ['USER', 'SERVICE'],
          description: 'Kind of account.',
        },
        { name: 'email', type: 'varchar', nullable: true, description: 'Contact email.' },
      ]);
    });

    it('names a related module only when it is declared and the account can read it', async () => {
      const client = await connect(['iam.account.get', 'iam.role.get']);

      const result = await client.callTool({
        name: 'describe_resource',
        arguments: { module: 'iam/account' },
      });

      expect(JSON.parse(textOf(result)).relations).toEqual([
        { name: 'role', cardinality: 'one', targetAggregate: 'IamRole', targetModule: 'iam/role' },
        { name: 'tags', cardinality: 'many', targetAggregate: 'IamTag', targetModule: null },
      ]);
    });

    it('answers a related module the account cannot read exactly as an undeclared one', async () => {
      const client = await connect(['iam.account.get']);

      const result = await client.callTool({
        name: 'describe_resource',
        arguments: { module: 'iam/account' },
      });

      expect(JSON.parse(textOf(result)).relations).toEqual([
        { name: 'role', cardinality: 'one', targetAggregate: 'IamRole', targetModule: null },
        { name: 'tags', cardinality: 'many', targetAggregate: 'IamTag', targetModule: null },
      ]);
    });

    it('answers an unreadable module exactly as an unknown one', async () => {
      const client = await connect(['iam.account.get']);

      const unreadable = await client.callTool({
        name: 'describe_resource',
        arguments: { module: 'iam/role' },
      });
      const unknown = await client.callTool({
        name: 'describe_resource',
        arguments: { module: 'iam/nope' },
      });

      expect(unreadable.isError).toBe(true);
      expect(unknown.isError).toBe(true);
      expect(textOf(unreadable).replace('iam/role', 'X')).toBe(
        textOf(unknown).replace('iam/nope', 'X'),
      );
      expect(textOf(unreadable)).not.toContain('properties');
    });
  });

  describe('query_resource', () => {
    const rows = { total: 2, count: 1, rows: [{ id: 'a', type: 'USER' }] };
    const okClient = (): McpGraphqlClient => ({
      execute: vi.fn().mockResolvedValue({ data: { iamPaginateAccounts: rows } }),
    });

    it('posts the entry paginate operation with the caller authorization and the query DSL', async () => {
      const graphql = okClient();
      const client = await connect(['iam.account.get'], graphql);

      const result = await client.callTool({
        name: 'query_resource',
        arguments: {
          module: 'iam/account',
          where: { type: { eq: 'USER' } },
          order: [{ field: 'email', dir: 'asc' }],
          limit: 10,
        },
      });

      expect(JSON.parse(textOf(result))).toEqual(rows);
      const call = vi.mocked(graphql.execute).mock.calls[0][0];
      expect(call.authorization).toBe(AUTHORIZATION);
      expect(call.query).toContain('iamPaginateAccounts');
      expect(call.variables).toEqual({
        query: {
          where: { type: { eq: 'USER' } },
          order: [{ field: 'email', dir: 'asc' }],
          limit: 10,
        },
      });
    });

    it('defaults the limit to 25', async () => {
      const graphql = okClient();
      const client = await connect(['iam.account.get'], graphql);

      await client.callTool({ name: 'query_resource', arguments: { module: 'iam/account' } });

      expect(vi.mocked(graphql.execute).mock.calls[0][0].variables).toEqual({
        query: { limit: 25 },
      });
    });

    it('refuses a limit above 100, naming the maximum, and runs no query', async () => {
      const graphql = okClient();
      const client = await connect(['iam.account.get'], graphql);

      const result = await client.callTool({
        name: 'query_resource',
        arguments: { module: 'iam/account', limit: 500 },
      });

      expect(result.isError).toBe(true);
      expect(textOf(result)).toContain('100');
      expect(graphql.execute).not.toHaveBeenCalled();
    });

    it('answers an unreadable module as an unknown one and runs no query', async () => {
      const graphql = okClient();
      const client = await connect(['iam.account.get'], graphql);

      const unreadable = await client.callTool({
        name: 'query_resource',
        arguments: { module: 'iam/role' },
      });
      const unknown = await client.callTool({
        name: 'query_resource',
        arguments: { module: 'iam/nope' },
      });

      expect(unreadable.isError).toBe(true);
      expect(textOf(unreadable).replace('iam/role', 'X')).toBe(
        textOf(unknown).replace('iam/nope', 'X'),
      );
      expect(graphql.execute).not.toHaveBeenCalled();
    });

    it('surfaces the DSL validation message as a tool error and keeps the session usable', async () => {
      const graphql: McpGraphqlClient = {
        execute: vi
          .fn()
          .mockResolvedValueOnce({ errors: [{ message: 'Operator like is not supported.' }] })
          .mockResolvedValueOnce({ data: { iamPaginateAccounts: rows } }),
      };
      const client = await connect(['iam.account.get'], graphql);

      const failed = await client.callTool({
        name: 'query_resource',
        arguments: { module: 'iam/account', where: { email: { like: '%a%' } } },
      });
      const next = await client.callTool({
        name: 'query_resource',
        arguments: { module: 'iam/account' },
      });

      expect(failed.isError).toBe(true);
      expect(textOf(failed)).toContain('Operator like is not supported.');
      expect(next.isError).toBeFalsy();
    });

    it('reports a transport failure without leaking its detail', async () => {
      const graphql: McpGraphqlClient = {
        execute: vi.fn().mockRejectedValue(new Error('connect ECONNREFUSED 127.0.0.1:9')),
      };
      const client = await connect(['iam.account.get'], graphql);

      const result = await client.callTool({
        name: 'query_resource',
        arguments: { module: 'iam/account' },
      });

      expect(result.isError).toBe(true);
      expect(textOf(result)).not.toContain('ECONNREFUSED');
    });
  });
});
