/**
 * e2e: health endpoint tests.
 *
 * Verifies:
 * - GET /api/health returns 200 with { status: 'ok', version, timestamp } without authentication.
 * - The version equals the exact version in backend/package.json (catches sentinel regression).
 * - The timestamp is a valid ISO 8601 string.
 *
 * Uses a minimal NestJS application (no database, no Sequelize) so the test is isolated and fast.
 * The global 'api' prefix is applied via app.setGlobalPrefix to mirror the real bootstrap.
 */

import { HealthModule } from '@aurora/modules/health/index.js';
import { INestApplication, Module } from '@nestjs/common';
import { ConfigModule } from '@nestjs/config';
import { Test } from '@nestjs/testing';
import * as fs from 'node:fs';
import * as path from 'node:path';
import request from 'supertest';
import type { App } from 'supertest/types.js';

const backendPackageJson = JSON.parse(
  fs.readFileSync(path.resolve(import.meta.dirname, '../../../package.json'), 'utf-8'),
) as { version: string };
const expectedVersion = backendPackageJson.version;

@Module({
  imports: [ConfigModule.forRoot({ isGlobal: true }), HealthModule],
})
class TestAppModule {}

describe('Health endpoint (e2e)', () => {
  let app: INestApplication<App>;

  beforeAll(async () => {
    const moduleRef = await Test.createTestingModule({
      imports: [TestAppModule],
    }).compile();

    app = moduleRef.createNestApplication();
    app.setGlobalPrefix('api');
    await app.listen(0, '127.0.0.1');
  });

  afterAll(async () => {
    await app.close();
  });

  it('GET /api/health returns 200 without authentication', async () => {
    await request(app.getHttpServer()).get('/api/health').expect(200);
  });

  it('GET /api/health response has status: "ok"', async () => {
    const res = await request(app.getHttpServer()).get('/api/health').expect(200);
    expect(res.body.status).toBe('ok');
  });

  it('GET /api/health response version equals the backend package.json version', async () => {
    // Exact equality catches a sentinel regression: '0.0.0' would fail here
    // because the real backend version is '0.0.1'.
    const res = await request(app.getHttpServer()).get('/api/health').expect(200);
    expect(res.body.version).toBe(expectedVersion);
  });

  it('GET /api/health response has a valid ISO 8601 timestamp', async () => {
    const res = await request(app.getHttpServer()).get('/api/health').expect(200);
    const timestamp = res.body.timestamp as string;
    expect(typeof timestamp).toBe('string');
    expect(new Date(timestamp).toISOString()).toBe(timestamp);
  });
});
