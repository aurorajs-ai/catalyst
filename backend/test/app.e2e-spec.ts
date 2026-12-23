import { applySecurityHeaders } from '@aurora/services/index.js';
import { INestApplication } from '@nestjs/common';
import { Test, TestingModule } from '@nestjs/testing';
import request from 'supertest';
import type { App } from 'supertest/types.js';
import { AppModule } from './../src/app.module.js';

describe('AppController (e2e)', () => {
  let app: INestApplication<App>;

  const createApp = async (graphqlPlayground: boolean): Promise<INestApplication<App>> => {
    const moduleFixture: TestingModule = await Test.createTestingModule({
      imports: [AppModule],
    }).compile();

    const nestApp = moduleFixture.createNestApplication<INestApplication<App>>();
    // Same call as main.ts: the testing module does not run the bootstrap.
    applySecurityHeaders(nestApp, { graphqlPlayground });
    await nestApp.listen(0, '127.0.0.1');
    return nestApp;
  };

  // The first boot applies every migration: up to 9.8 s measured in CI, against a default of 10 s.
  beforeEach(async () => {
    app = await createApp(false);
  }, 60_000);

  afterEach(async () => {
    await app.close();
  });

  it('/ (GET)', () => {
    return request(app.getHttpServer()).get('/').expect(200).expect('Hello World!');
  });

  it('sends the security headers', async () => {
    const response = await request(app.getHttpServer()).get('/').expect(200);

    expect(response.headers['content-security-policy']).toContain("default-src 'self'");
    expect(response.headers['strict-transport-security']).toContain('max-age=');
    expect(response.headers['x-frame-options']).toBe('SAMEORIGIN');
    // The frontend loads public storage files from another origin.
    expect(response.headers['cross-origin-resource-policy']).toBe('cross-origin');
    expect(response.headers['x-powered-by']).toBeUndefined();
  });

  it('keeps the strict CSP on the GraphiQL page when the playground is off', async () => {
    const response = await request(app.getHttpServer()).get('/graphql').set('Accept', 'text/html');

    expect(response.headers['content-security-policy']).toContain("script-src 'self';");
  });

  describe('with the GraphQL playground on', () => {
    beforeEach(async () => {
      await app.close();
      app = await createApp(true);
    });

    it('allows the GraphiQL scripts on its page only', async () => {
      const page = await request(app.getHttpServer()).get('/graphql').set('Accept', 'text/html');
      const api = await request(app.getHttpServer()).get('/');

      expect(page.headers['content-security-policy']).toContain(
        "script-src 'self' 'unsafe-inline' https://unpkg.com",
      );
      expect(api.headers['content-security-policy']).toContain("script-src 'self';");
    });
  });
});
