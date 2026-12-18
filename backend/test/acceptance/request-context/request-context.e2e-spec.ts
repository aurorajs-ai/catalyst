/**
 * E2E — request context (change `add-request-context`, T-458).
 *
 * Proves, through a fully-booted `AppModule`, that the module-registered middleware opens a context
 * for REST and GraphQL, echoes or replaces `x-correlation-id`, and that the identity the
 * authentication guard writes reaches the handler of an `@Auth` endpoint.
 *
 * `OAUTH_STRATEGY=none` keeps the suite free of credentials: the guard then writes the anonymous
 * actor, which still proves the guard's write reaches the handler. The JWT identity shape is
 * covered by the guard's unit specs. `REDIS_DB` points the booted queue workers at a database no
 * running backend uses, so they never consume jobs of another instance.
 */
vi.hoisted(() => {
  process.env.OAUTH_STRATEGY = 'none';
  process.env.REDIS_DB = '15';
  // The probe below extends the schema; do not rewrite the committed `src/@api/graphql.ts` for it.
  process.env.GRAPHQL_CREATE_DEFINITIONS = 'false';
});

import { Auth } from '@aurora/decorators/index.js';
import { SchemaStoreService } from '@aurora/modules/graphql/schema-store.service.js';
import { RequestContext } from '@aurorajs.dev/core-back';
import { Controller, Get, INestApplication, Module } from '@nestjs/common';
import { ConfigService } from '@nestjs/config';
import { Query, Resolver } from '@nestjs/graphql';
import { Test, TestingModule } from '@nestjs/testing';
import { GraphQLSchema } from 'graphql';
import GraphQLJSON from 'graphql-type-json';
import { mkdtempSync, rmSync, writeFileSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
import request from 'supertest';
import type { App } from 'supertest/types.js';
import { AppModule } from '../../../src/app.module.js';

const UUID = /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/;

/** Test-only endpoint: reads the context from inside an `@Auth` handler, after an `await`. */
@Controller('request-context-probe')
@Auth()
class RequestContextProbeController {
  @Get()
  async read(): Promise<Record<string, unknown>> {
    await new Promise((resolve) => setTimeout(resolve, 5));
    return {
      actor: RequestContext.actor,
      impersonatedBy: RequestContext.impersonatedBy,
      tenants: RequestContext.tenants,
      correlationId: RequestContext.correlationId,
    };
  }
}

/** Test-only endpoint WITHOUT `@Auth`: no guard runs, so nobody writes an identity. */
@Controller('request-context-public-probe')
class RequestContextPublicProbeController {
  @Get()
  read(): Record<string, unknown> {
    return { actor: RequestContext.actor };
  }
}

/** Test-only GraphQL probe: reads the context after an `await`, as a real resolver would. */
@Resolver()
class RequestContextProbeResolver {
  @Auth()
  @Query('requestContextProbe')
  async read(): Promise<Record<string, unknown>> {
    await new Promise((resolve) => setTimeout(resolve, 5));
    return { actor: RequestContext.actor, correlationId: RequestContext.correlationId };
  }
}

@Module({
  controllers: [RequestContextProbeController, RequestContextPublicProbeController],
  providers: [RequestContextProbeResolver],
})
class RequestContextProbeModule {}

/**
 * The probe's schema lives in a private temp directory, never under the backend tree: the app
 * loads `./**\/*.graphql` from the working directory, so a file there would reach every suite that
 * boots the app in parallel, and an aborted run would leave it behind. The GraphQL module options
 * are overridden below to add that directory to `typePaths`.
 */
const PROBE_DIR = mkdtempSync(join(tmpdir(), 'request-context-probe-'));
const PROBE_SCHEMA = join(PROBE_DIR, 'probe-schema.graphql');

describe('request context (e2e)', () => {
  let app: INestApplication<App>;

  beforeAll(async () => {
    writeFileSync(PROBE_SCHEMA, 'type Query {\n  requestContextProbe: JSON\n}\n');
    const moduleRef: TestingModule = await Test.createTestingModule({
      imports: [AppModule, RequestContextProbeModule],
    })
      .overrideProvider('GqlModuleOptions')
      .useFactory({
        factory: (configService: ConfigService, schemaStoreService: SchemaStoreService) => ({
          context: ({ req }: { req: unknown }) => ({ req }),
          debug: configService.get('GRAPHQL_DEBUG') === 'true',
          playground: false,
          typePaths: ['./**/*.graphql', PROBE_SCHEMA],
          resolvers: { JSON: GraphQLJSON },
          transformSchema: (schema: GraphQLSchema) => {
            schemaStoreService.load(schema);
            return schema;
          },
        }),
        inject: [ConfigService, SchemaStoreService],
      })
      .compile();

    app = moduleRef.createNestApplication();
    await app.listen(0, '127.0.0.1');
  });

  afterAll(async () => {
    await app.close();
    rmSync(PROBE_DIR, { recursive: true, force: true });
  });

  it('REST: adopts a valid x-correlation-id and echoes it', async () => {
    const res = await request(app.getHttpServer())
      .get('/request-context-probe')
      .set('x-correlation-id', 'order-2026_000123')
      .expect(200);

    expect(res.headers['x-correlation-id']).toBe('order-2026_000123');
    expect(res.body.correlationId).toBe('order-2026_000123');
  });

  it('REST: generates a UUID when the header is absent, and the handler reads the same one', async () => {
    const res = await request(app.getHttpServer()).get('/request-context-probe').expect(200);

    expect(res.headers['x-correlation-id']).toMatch(UUID);
    expect(res.body.correlationId).toBe(res.headers['x-correlation-id']);
  });

  it('REST: replaces an invalid x-correlation-id instead of echoing it', async () => {
    const tooLong = 'a'.repeat(129);

    const res = await request(app.getHttpServer())
      .get('/request-context-probe')
      .set('x-correlation-id', tooLong)
      .expect(200);

    expect(res.headers['x-correlation-id']).toMatch(UUID);
    expect(res.headers['x-correlation-id']).not.toBe(tooLong);
    expect(res.body.correlationId).toBe(res.headers['x-correlation-id']);
  });

  it('REST: the identity written by the guard reaches the @Auth handler', async () => {
    const res = await request(app.getHttpServer()).get('/request-context-probe').expect(200);

    expect(res.body.actor).toEqual({ kind: 'anonymous', id: 'anonymous' });
    expect(res.body.impersonatedBy).toBeNull();
    expect(res.body.tenants).toEqual([]);
  });

  it('REST: concurrent requests read their own correlation id', async () => {
    const [a, b] = await Promise.all([
      request(app.getHttpServer()).get('/request-context-probe').set('x-correlation-id', 'req-A'),
      request(app.getHttpServer()).get('/request-context-probe').set('x-correlation-id', 'req-B'),
    ]);

    expect(a.body.correlationId).toBe('req-A');
    expect(b.body.correlationId).toBe('req-B');
  });

  it('GraphQL: echoes a valid x-correlation-id', async () => {
    const res = await request(app.getHttpServer())
      .post('/graphql')
      .set('x-correlation-id', 'gql-trace_1')
      .send({ query: '{ hello }' })
      .expect(200);

    expect(res.body.data.hello).toBe('Hello world!');
    expect(res.headers['x-correlation-id']).toBe('gql-trace_1');
  });

  it('GraphQL: replaces an invalid x-correlation-id', async () => {
    const res = await request(app.getHttpServer())
      .post('/graphql')
      .set('x-correlation-id', 'has space')
      .send({ query: '{ hello }' })
      .expect(200);

    expect(res.headers['x-correlation-id']).toMatch(UUID);
  });

  it('GraphQL: a resolver reads the sent correlation id and the anonymous actor after an await', async () => {
    const res = await request(app.getHttpServer())
      .post('/graphql')
      .set('x-correlation-id', 'gql-probe_7')
      .send({ query: '{ requestContextProbe }' })
      .expect(200);

    expect(res.body.errors).toBeUndefined();
    expect(res.body.data.requestContextProbe).toEqual({
      actor: { kind: 'anonymous', id: 'anonymous' },
      correlationId: 'gql-probe_7',
    });
  });

  it('REST: an endpoint without @Auth reads a null actor', async () => {
    const res = await request(app.getHttpServer()).get('/request-context-public-probe').expect(200);

    expect(res.body.actor).toBeNull();
  });
});
