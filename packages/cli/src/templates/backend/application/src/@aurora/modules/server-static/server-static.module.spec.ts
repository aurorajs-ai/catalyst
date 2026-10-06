import { INestApplication } from '@nestjs/common';
import { NestFactory } from '@nestjs/core';
import { mkdir, rm, writeFile } from 'node:fs/promises';
import { join } from 'node:path';
import request from 'supertest';

import { ServerStaticModule } from './server-static.module.js';

const PUBLIC_PATH_ENV_KEY = 'STORAGE_ACCOUNT_PUBLIC_PATH';

// The public storage root is served from the backend origin, so an uploaded
// `.svg` or `.html` carrying script would run there (stored XSS). Every file of
// that root must reach the browser with script disabled and type sniffing off.
describe('ServerStaticModule (public storage root)', () => {
  // The module resolves the root as `process.cwd()` + the env value. No leading
  // dot: serve-static ignores dot-segments, so a `.tmp-*` root would 404.
  const publicRootName = `tmp-storage-public-${Date.now()}-${Math.random().toString(36).slice(2)}`;
  const publicRootAbsolute = join(process.cwd(), publicRootName);
  const originalPublicPath = process.env[PUBLIC_PATH_ENV_KEY];

  let app: INestApplication;

  beforeAll(async () => {
    process.env[PUBLIC_PATH_ENV_KEY] = publicRootName;
    await mkdir(publicRootAbsolute, { recursive: true });
    await writeFile(
      join(publicRootAbsolute, 'evil.svg'),
      '<svg xmlns="http://www.w3.org/2000/svg"><script>alert(1)</script></svg>',
    );

    // NestFactory, not Test.createTestingModule: serve-static picks its loader
    // from the HTTP adapter while the module compiles, and a testing module has
    // no adapter yet at that point, so it would silently register nothing.
    app = await NestFactory.create(ServerStaticModule, { logger: false });
    await app.init();
  });

  afterAll(async () => {
    await app.close();
    await rm(publicRootAbsolute, { recursive: true, force: true });
    if (originalPublicPath === undefined) delete process.env[PUBLIC_PATH_ENV_KEY];
    else process.env[PUBLIC_PATH_ENV_KEY] = originalPublicPath;
  });

  it('serves an uploaded SVG with script-src none CSP and nosniff headers', async () => {
    const response = await request(app.getHttpServer())
      .get(`/${publicRootName}/evil.svg`)
      .expect(200);

    expect(response.headers['content-security-policy']).toBe("script-src 'none'");
    expect(response.headers['x-content-type-options']).toBe('nosniff');
  });
});
