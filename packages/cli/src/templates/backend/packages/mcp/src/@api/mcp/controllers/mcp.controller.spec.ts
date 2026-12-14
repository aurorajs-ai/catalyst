import {
  MCP_CONFIGURATION,
  MCP_FIELD_SCHEMA_REGISTRY,
  MCP_GRAPHQL_CLIENT,
  MCP_MODULE_ENTRIES,
  type McpConfiguration,
  type McpGraphqlClient,
} from '@app/mcp/domain/index.js';
import { ExecutionContext, INestApplication } from '@nestjs/common';
import { Test } from '@nestjs/testing';
import request from 'supertest';
import type { App } from 'supertest/types.js';
import { McpExceptionFilter, McpGuard } from '../infrastructure/index.js';
import { McpController } from './mcp.controller.js';

const CONFIGURATION: McpConfiguration = {
  resourceUrl: 'https://erp.example/mcp',
  resourcePath: 'mcp',
  metadataPath: '.well-known/oauth-protected-resource/mcp',
  metadataUrl: 'https://erp.example/.well-known/oauth-protected-resource/mcp',
  authorizationServer: 'https://erp.example',
};
const ENTRY = {
  aggregateName: 'IamAccount',
  description: 'Accounts.',
  id: 'iam/account',
  paginateOperation: 'iamPaginateAccounts',
  permission: 'iam.account.get',
};
const MCP_HEADERS = { accept: 'application/json, text/event-stream' };

describe('McpController', () => {
  let app: INestApplication<App>;
  const graphql: McpGraphqlClient = {
    execute: vi.fn().mockResolvedValue({
      data: { iamPaginateAccounts: { total: 1, count: 1, rows: [{ id: 'a' }] } },
    }),
  };

  beforeEach(async () => {
    vi.mocked(graphql.execute).mockClear();
    const moduleRef = await Test.createTestingModule({
      controllers: [McpController],
      providers: [
        McpExceptionFilter,
        { provide: MCP_CONFIGURATION, useValue: CONFIGURATION },
        { provide: MCP_MODULE_ENTRIES, useValue: [ENTRY] },
        { provide: MCP_FIELD_SCHEMA_REGISTRY, useValue: { IamAccount: [] } },
        { provide: MCP_GRAPHQL_CLIENT, useValue: graphql },
      ],
    })
      .overrideGuard(McpGuard)
      .useValue({
        canActivate(context: ExecutionContext) {
          const req = context
            .switchToHttp()
            .getRequest<{ headers: Record<string, string>; user?: unknown }>();
          if (!req.headers.authorization) return false;
          req.user = { dPermissions: { all: ['iam.account.get'] } };
          return true;
        },
      })
      .compile();
    app = moduleRef.createNestApplication();
    await app.init();
  });

  afterEach(async () => {
    await app.close();
  });

  const rpc = (body: object) =>
    request(app.getHttpServer())
      .post('/mcp')
      .set(MCP_HEADERS)
      .set('Authorization', 'Bearer caller-token')
      .send(body);

  it('serves a stateless initialize without opening a session', async () => {
    const res = await rpc({
      jsonrpc: '2.0',
      id: 1,
      method: 'initialize',
      params: {
        protocolVersion: '2025-06-18',
        capabilities: {},
        clientInfo: { name: 'spec', version: '0' },
      },
    }).expect(200);

    expect(res.body.result.serverInfo.name).toBe('aurora');
    expect(res.headers['mcp-session-id']).toBeUndefined();
  });

  it('runs a tool as the caller: permissions from the principal, token forwarded to GraphQL', async () => {
    const res = await rpc({
      jsonrpc: '2.0',
      id: 2,
      method: 'tools/call',
      params: { name: 'query_resource', arguments: { module: 'iam/account' } },
    }).expect(200);

    expect(JSON.parse(res.body.result.content[0].text).rows).toEqual([{ id: 'a' }]);
    expect(vi.mocked(graphql.execute).mock.calls[0][0].authorization).toBe('Bearer caller-token');
  });

  it('does not run the controller when the guard refuses', async () => {
    await request(app.getHttpServer())
      .post('/mcp')
      .set(MCP_HEADERS)
      .send({ jsonrpc: '2.0', id: 3, method: 'tools/list' })
      .expect(403);

    expect(graphql.execute).not.toHaveBeenCalled();
  });

  it('answers GET with 405, since no server-initiated stream exists', async () => {
    const res = await request(app.getHttpServer())
      .get('/mcp')
      .set('Authorization', 'Bearer caller-token')
      .expect(405);

    expect(res.headers.allow).toBe('POST');
  });

  it('answers DELETE with 405, since there is no session to terminate', async () => {
    const res = await request(app.getHttpServer())
      .delete('/mcp')
      .set('Authorization', 'Bearer caller-token')
      .expect(405);

    expect(res.headers.allow).toBe('POST');
  });
});
