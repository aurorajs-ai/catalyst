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
});

import { Auth } from '@aurora/decorators/index.js';
import { RequestContext } from '@aurorajs.dev/core-back';
import { Controller, Get, INestApplication, Module } from '@nestjs/common';
import { Test, TestingModule } from '@nestjs/testing';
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

@Module({ controllers: [RequestContextProbeController] })
class RequestContextProbeModule {}

describe('request context (e2e)', () => {
  let app: INestApplication<App>;

  beforeAll(async () => {
    const moduleRef: TestingModule = await Test.createTestingModule({
      imports: [AppModule, RequestContextProbeModule],
    }).compile();

    app = moduleRef.createNestApplication();
    await app.init();
  });

  afterAll(async () => {
    await app.close();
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
});
