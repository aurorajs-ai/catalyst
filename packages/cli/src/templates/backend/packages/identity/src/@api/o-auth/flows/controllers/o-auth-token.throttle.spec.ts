/**
 * The request budget of `POST /o-auth/token` and `POST /o-auth/revoke`, over HTTP: per `client_id`
 * and IP for HTTP Basic of a registered confidential application, per IP for the rest. The handlers
 * and the application lookup are fakes, the guard is real.
 */
import { InvalidClientError } from '@app/o-auth/flows/domain/errors/index.js';
import type { INestApplication } from '@nestjs/common';
import { Test } from '@nestjs/testing';
import request from 'supertest';
import type { App } from 'supertest/types.js';

const REGISTERED: Record<string, string> = {
  satellite: 'CLIENT_SECRET_BASIC',
  other: 'CLIENT_SECRET_BASIC',
  'public-app': 'NONE',
};

const ENDPOINTS = ['/o-auth/token', '/o-auth/revoke'];

/** A fresh registry per app: the limits are read when the controllers load. */
const bootApp = async (): Promise<INestApplication<App>> => {
  vi.resetModules();
  const { ThrottlerModule } = await import('@nestjs/throttler');
  const { OAuthCreateTokenHandler, OAuthRevokeTokenHandler } =
    await import('@app/o-auth/flows/index.js');
  const { OAuthFindApplicationService } = await import('@app/o-auth/application/index.js');
  const { OAuthCreateTokenController } = await import('./o-auth-create-token.controller.js');
  const { OAuthRevokeTokenController } = await import('./o-auth-revoke-token.controller.js');

  const handler = {
    main: vi.fn(async ({ clientSecret }: { clientSecret: string | null }) => {
      if (clientSecret === 'wrong') throw new InvalidClientError();
      return {};
    }),
  };

  const findApplication = {
    main: vi.fn(async ({ where }: { where: { code: { eq: string } } }) => {
      const code = where.code.eq;
      // PostgreSQL refuses this byte in a text value.
      if (code.includes('\0')) throw new Error('invalid byte sequence');
      return REGISTERED[code] ? { code, tokenEndpointAuthMethod: REGISTERED[code] } : null;
    }),
  };

  const moduleRef = await Test.createTestingModule({
    imports: [ThrottlerModule.forRoot([{ name: 'default', limit: 100, ttl: 60_000 }])],
    controllers: [OAuthCreateTokenController, OAuthRevokeTokenController],
    providers: [
      { provide: OAuthCreateTokenHandler, useValue: handler },
      { provide: OAuthRevokeTokenHandler, useValue: handler },
      { provide: OAuthFindApplicationService, useValue: findApplication },
    ],
  }).compile();

  const app = moduleRef.createNestApplication<INestApplication<App>>();
  // Lets a test choose the client address.
  app.getHttpAdapter().getInstance().set('trust proxy', true);
  await app.listen(0, '127.0.0.1');
  return app;
};

const basic = (clientId: string, secret: string): string =>
  `Basic ${Buffer.from(`${clientId}:${secret}`).toString('base64')}`;

describe('OAuth token endpoints — request budget', () => {
  let app: INestApplication<App>;

  const post = (path: string, authorization?: string, ip = '10.0.0.1') => {
    const call = request(app.getHttpServer())
      .post(path)
      .set('X-Forwarded-For', ip)
      .type('form')
      .send({ grant_type: 'refresh_token', client_id: 'public-app' });
    return authorization ? call.set('Authorization', authorization) : call;
  };

  const statuses = async (times: number, send: () => ReturnType<typeof post>) => {
    const seen: number[] = [];
    for (let i = 0; i < times; i++) seen.push((await send()).status);
    return seen;
  };

  afterEach(async () => {
    vi.unstubAllEnvs();
    await app?.close();
  });

  describe.each(ENDPOINTS)('%s with the default limits', (path) => {
    beforeEach(async () => {
      app = await bootApp();
    });

    it('answers 429 with Retry-After to the 6th request of a public client', async () => {
      expect(await statuses(5, () => post(path))).not.toContain(429);

      const sixth = await post(path);

      expect(sixth.status).toBe(429);
      expect(Number(sixth.headers['retry-after'])).toBeGreaterThan(0);
    });

    it('lets one confidential client send 60 requests', async () => {
      const seen = await statuses(60, () => post(path, basic('satellite', 'right')));

      expect(seen).not.toContain(429);
    });

    it.each(['right', 'wrong'])(
      'answers 429 to request 121 of a confidential client with a %s secret',
      async (secret) => {
        const seen = await statuses(120, () => post(path, basic('satellite', 'wrong')));
        expect(seen).not.toContain(429);

        const last = await post(path, basic('satellite', secret));

        expect(last.status).toBe(429);
        expect(Number(last.headers['retry-after'])).toBeGreaterThan(0);
      },
    );

    it('counts each client_id and each address on its own', async () => {
      await statuses(121, () => post(path, basic('satellite', 'right')));

      expect((await post(path, basic('satellite', 'right'))).status).toBe(429);
      expect((await post(path, basic('other', 'right'))).status).not.toBe(429);
      expect((await post(path, basic('satellite', 'right'), '10.0.0.2')).status).not.toBe(429);
      expect((await post(path)).status).not.toBe(429);
    });

    it('spends the public budget of the address on invented client names, however many', async () => {
      let name = 0;
      const send = () => post(path, basic(`invented-${name++}`, 'guess'));
      expect(await statuses(5, send)).not.toContain(429);

      expect((await send()).status).toBe(429);
      expect((await post(path)).status).toBe(429);
      expect((await post(path, basic('satellite', 'right'))).status).not.toBe(429);
    });

    it.each(['public-app', 'nul\0byte'])(
      'counts HTTP Basic for %j, which is no confidential application, in the public budget',
      async (clientId) => {
        await statuses(5, () => post(path, basic(clientId, 'guess')));

        expect((await post(path, basic(clientId, 'guess'))).status).toBe(429);
        expect((await post(path)).status).toBe(429);
      },
    );

    it.each(['Basic bm8tY29sb24=', 'Basic ', 'Bearer some-token'])(
      'counts the unreadable header %j in the public budget',
      async (authorization) => {
        await statuses(5, () => post(path));

        expect((await post(path, authorization)).status).toBe(429);
      },
    );
  });

  it('takes the public limit from THROTTLE_OAUTH_TOKEN_LIMIT', async () => {
    vi.stubEnv('THROTTLE_OAUTH_TOKEN_LIMIT', '100');
    app = await bootApp();

    expect(await statuses(100, () => post('/o-auth/token'))).not.toContain(429);
    expect((await post('/o-auth/token')).status).toBe(429);
  });

  it('takes the confidential limit from THROTTLE_OAUTH_CONFIDENTIAL_CLIENT_LIMIT', async () => {
    vi.stubEnv('THROTTLE_OAUTH_CONFIDENTIAL_CLIENT_LIMIT', '7');
    app = await bootApp();
    const send = () => post('/o-auth/token', basic('satellite', 'right'));

    expect(await statuses(7, send)).not.toContain(429);
    expect((await send()).status).toBe(429);
  });
});
