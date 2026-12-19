/* eslint-disable camelcase -- Coolify API field names are snake_case */
import { expect } from 'chai';
import { readFileSync } from 'node:fs';
import { join } from 'node:path';

import type { CoolifyEnvironmentTarget } from '../../src/deploy/domain/deployment-resolver.ts';

import {
  applicationBody,
  databaseResourceNames,
  desiredVariables,
  environmentBody,
  envVarBody,
  postgresBody,
  projectBody,
  readPostgres,
  readRedisPassword,
  redisBody,
  storageBody,
  UPLOAD_VOLUMES,
} from '../../src/deploy/domain/coolify-desired-state.ts';
import {
  diffApplication,
  diffVariables,
  type EnvRow,
} from '../../src/deploy/domain/coolify-diff.ts';
import { findProductName } from './fixtures/product-context.ts';

function fixture<T>(name: string): T {
  return JSON.parse(
    readFileSync(join(process.cwd(), 'test/deploy/fixtures/coolify', name), 'utf8'),
  ) as T;
}

interface AppResource extends Record<string, unknown> {
  name: string;
  uuid: string;
}

const BACK = fixture<AppResource>('application-backend.json');
const FRONT = fixture<AppResource>('application-frontend.json');
const POSTGRES = fixture<Record<string, string>>('postgresql.json');
const REDIS = fixture<Record<string, string>>('redis.json');
const ROW = fixture<EnvRow>('env-row.json');

const IDS = { projectUuid: 'project-uuid', serverUuid: 'server-uuid' };
const PEM_PRIVATE = '-----BEGIN RSA PRIVATE KEY-----\nPLACEHOLDER\n-----END RSA PRIVATE KEY-----\n';
const PEM_PUBLIC = '-----BEGIN RSA PUBLIC KEY-----\nPLACEHOLDER\n-----END RSA PUBLIC KEY-----\n';

function makeTarget(overrides: Partial<CoolifyEnvironmentTarget['back']> = {}): CoolifyEnvironmentTarget {
  return {
    back: {
      database: { name: 'prod_db', type: 'postgresql', user: 'prod_user' },
      dir: 'backend',
      dnsZone: undefined,
      domain: 'api.example.test',
      dotEnvEnc: '.env.prod.enc',
      image: 'ghcr.io/example-org/example/backend',
      redis: true,
      ...overrides,
    },
    front: {
      dnsZone: undefined,
      domain: 'app.example.test',
      envConfiguration: 'prod',
      image: 'ghcr.io/example-org/example/frontend',
    },
    name: 'prod',
    project: { name: 'example', repo: 'example-org/example' },
    runner: false,
    server: { host: '203.0.113.10', port: 22, privateKeyPath: '/k', user: 'root' },
    source: 'main',
  };
}

const DECRYPTED = { APP_CORS_ORIGIN: 'https://app.example.test', DATABASE_MIGRATE_ON_BOOT: 'true' };

function variablesOf(target = makeTarget()): Record<string, string> {
  return desiredVariables({
    decrypted: DECRYPTED,
    oauth: { privateKey: PEM_PRIVATE, publicKey: PEM_PUBLIC },
    postgres: target.back.database
      ? { ...readPostgres(POSTGRES), uuid: POSTGRES.uuid }
      : undefined,
    redis: target.back.redis
      ? { password: readRedisPassword(REDIS), uuid: REDIS.uuid }
      : undefined,
    target,
  });
}

/** The rows `GET /applications/{uuid}/envs` returns: every key twice, once as a preview copy. */
function rowsFor(variables: Record<string, string>): EnvRow[] {
  return Object.entries(variables).flatMap(([key, value], index) => [false, true].map((preview) => ({
    ...ROW,
    is_literal: true,
    is_multiline: value.includes('\n'),
    is_preview: preview,
    key,
    uuid: `${preview ? 'p' : 'r'}${index}`,
    // Coolify trims the trailing newline of a value (M3).
    value: value.replace(/\n+$/, ''),
  })));
}

function errorOf(action: () => unknown): string {
  try {
    action();
  } catch (error) {
    return (error as Error).message;
  }

  throw new Error('expected the action to throw');
}

describe('coolify desired state', () => {
  describe('request bodies', () => {
    it('names the project and the environment', () => {
      expect(projectBody(makeTarget())).to.deep.equal({ name: 'example' });
      expect(environmentBody(makeTarget())).to.deep.equal({ name: 'prod' });
    });

    it('names the databases by environment', () => {
      expect(databaseResourceNames('prod')).to.deep.equal({
        postgres: 'prod-postgres',
        redis: 'prod-redis',
      });
    });

    it('creates PostgreSQL with the given password and the declared user and database', () => {
      expect(postgresBody(makeTarget(), IDS, 'GENERATED-PG')).to.deep.equal({
        environment_name: 'prod',
        image: 'postgres:18-alpine',
        instant_deploy: true,
        name: 'prod-postgres',
        postgres_db: 'prod_db',
        postgres_password: 'GENERATED-PG',
        postgres_user: 'prod_user',
        project_uuid: 'project-uuid',
        server_uuid: 'server-uuid',
      });
    });

    it('creates Redis with the given password', () => {
      expect(redisBody(makeTarget(), IDS, 'GENERATED-REDIS')).to.deep.equal({
        environment_name: 'prod',
        image: 'redis:8-alpine',
        instant_deploy: true,
        name: 'prod-redis',
        project_uuid: 'project-uuid',
        redis_password: 'GENERATED-REDIS',
        server_uuid: 'server-uuid',
      });
    });

    it('refuses to build a PostgreSQL body for an environment without a database', () => {
      expect(() => postgresBody(makeTarget({ database: undefined }), IDS, 'x')).to.throw('database');
    });

    it('builds the backend with its image, tag, port, health check and https domain', () => {
      expect(applicationBody('backend', makeTarget(), IDS)).to.deep.equal({
        autogenerate_domain: false,
        docker_registry_image_name: 'ghcr.io/example-org/example/backend',
        docker_registry_image_tag: 'prod',
        domains: 'https://api.example.test',
        environment_name: 'prod',
        health_check_enabled: true,
        health_check_path: '/api/health',
        health_check_port: '3000',
        instant_deploy: false,
        name: 'prod-backend',
        ports_exposes: '3000',
        project_uuid: 'project-uuid',
        server_uuid: 'server-uuid',
      });
    });

    it('builds the frontend on port 80 with a GET / health check', () => {
      const body = applicationBody('frontend', makeTarget(), IDS);

      expect(body).to.deep.include({
        docker_registry_image_name: 'ghcr.io/example-org/example/frontend',
        domains: 'https://app.example.test',
        health_check_path: '/',
        health_check_port: '80',
        name: 'prod-frontend',
        ports_exposes: '80',
      });
    });

    it('sets no domains and asks Coolify to generate one when none is declared', () => {
      const body = applicationBody('backend', makeTarget({ domain: undefined }), IDS);

      expect(body).to.not.have.property('domains');
      expect(body.autogenerate_domain).to.equal(true);
    });

    it('never deploys at creation', () => {
      expect(applicationBody('backend', makeTarget(), IDS).instant_deploy).to.equal(false);
    });

    it('mounts uploads on a persistent volume at both paths', () => {
      expect(UPLOAD_VOLUMES.map((volume) => storageBody(volume))).to.deep.equal([
        { mount_path: '/app/backend/public', name: 'uploads-public', type: 'persistent' },
        { mount_path: '/app/backend/private', name: 'uploads-private', type: 'persistent' },
      ]);
    });
  });

  describe('runtime variables', () => {
    it('is the decrypted file plus the OAuth keys and both resources', () => {
      expect(variablesOf()).to.deep.equal({
        ...DECRYPTED,
        DATABASE_HOST: POSTGRES.uuid,
        DATABASE_PASSWORD: 'PLACEHOLDER-PG-PASSWORD',
        DATABASE_PORT: '5432',
        DATABASE_SCHEMA: 'prod_db',
        DATABASE_USER: 'prod_user',
        OAUTH_PRIVATE_KEY: PEM_PRIVATE,
        OAUTH_PUBLIC_KEY: PEM_PUBLIC,
        REDIS_HOST: REDIS.uuid,
        REDIS_PASSWORD: 'PLACEHOLDER-REDIS-PASSWORD',
        REDIS_PORT: '6379',
      });
    });

    it('has no DATABASE_* and no REDIS_* without the declarations', () => {
      const keys = Object.keys(variablesOf(makeTarget({ database: undefined, redis: false })));

      expect(keys.some((key) => key.startsWith('DATABASE_MIGRATE'))).to.equal(true);
      expect(keys.filter((key) => /^(DATABASE_(HOST|PORT|USER|PASSWORD|SCHEMA)|REDIS_)/.test(key))).to.deep.equal([]);
    });

    it('takes the database name and user from the resource, not from the declaration', () => {
      const variables = desiredVariables({
        decrypted: DECRYPTED,
        oauth: { privateKey: PEM_PRIVATE, publicKey: PEM_PUBLIC },
        postgres: { database: 'resource_db', password: 'p', user: 'resource_user', uuid: 'pg-uuid' },
        redis: { password: 'r', uuid: 'redis-uuid' },
        target: makeTarget(),
      });

      expect(variables.DATABASE_SCHEMA).to.equal('resource_db');
      expect(variables.DATABASE_USER).to.equal('resource_user');
      expect(readPostgres(POSTGRES)).to.include({ database: 'prod_db', user: 'prod_user' });
    });

    it('derives the PostgreSQL password from the resource', () => {
      expect(readPostgres(POSTGRES).password).to.equal('PLACEHOLDER-PG-PASSWORD');
      expect(() => readPostgres({})).to.throw('PostgreSQL');
    });

    it('derives the Redis password from internal_db_url, as the resource has no password field', () => {
      expect(readRedisPassword(REDIS)).to.equal('PLACEHOLDER-REDIS-PASSWORD');
      expect(REDIS).to.not.have.property('redis_password');
      expect(() => readRedisPassword({ internal_db_url: 'redis://nohost' })).to.throw('Redis');
    });

    it('sends every variable literal, runtime-only and multiline when it holds a newline', () => {
      expect(envVarBody('PLAIN', 'a$b')).to.deep.equal({
        is_buildtime: false,
        is_literal: true,
        is_multiline: false,
        is_runtime: true,
        key: 'PLAIN',
        value: 'a$b',
      });
      expect(envVarBody('PEM', PEM_PRIVATE).is_multiline).to.equal(true);
    });
  });

  describe('application diff', () => {
    it('yields no change for an equal resource', () => {
      expect(diffApplication(applicationBody('backend', makeTarget(), IDS), BACK).patch).to.deep.equal({});
      expect(diffApplication(applicationBody('frontend', makeTarget(), IDS), FRONT).patch).to.deep.equal({});
    });

    it('PATCHes exactly the one field that differs', () => {
      const diff = diffApplication(applicationBody('backend', makeTarget(), IDS), {
        ...BACK,
        health_check_path: '/old',
      });

      expect(diff.patch).to.deep.equal({ health_check_path: '/api/health' });
      expect(diff.fields).to.deep.equal(['health_check_path']);
    });

    it('reads the domain from fqdn and compares it with the desired domains', () => {
      const desired = applicationBody('backend', makeTarget({ domain: 'new.example.test' }), IDS);

      expect(diffApplication(desired, BACK).patch).to.deep.equal({
        domains: 'https://new.example.test',
      });
    });

    it('does not read fqdn when no domain is declared, as Coolify owns it', () => {
      const desired = applicationBody('backend', makeTarget({ domain: undefined }), IDS);

      expect(diffApplication(desired, { ...BACK, fqdn: 'https://generated.example' }).patch).to.deep.equal({});
    });

    it('treats a re-ordered comma list of domains as equal', () => {
      const desired = { ...applicationBody('backend', makeTarget(), IDS), domains: 'https://a.test,https://b.test' };

      expect(diffApplication(desired, { ...BACK, fqdn: 'https://b.test,https://a.test' }).patch).to.deep.equal({});
    });

    it('compares the health check port as text', () => {
      expect(
        diffApplication(applicationBody('backend', makeTarget(), IDS), { ...BACK, health_check_port: 3000 }).patch,
      ).to.deep.equal({});
    });

    it('fails on a differing ports_exposes, naming the application and the remedy, never a PATCH', () => {
      const message = errorOf(() =>
        diffApplication(applicationBody('backend', makeTarget(), IDS), { ...BACK, ports_exposes: '8080' }),
      );

      expect(message).to.include('prod-backend');
      expect(message).to.include('ports_exposes');
      expect(message).to.match(/delete the application/i);
    });
  });

  describe('variables diff', () => {
    it('yields no change for an applied state, ignoring preview rows and the trimmed newline', () => {
      const diff = diffVariables(variablesOf(), rowsFor(variablesOf()));

      expect(diff.upserts).to.deep.equal([]);
      expect(diff.removals).to.deep.equal([]);
      expect(diff.items).to.deep.equal([]);
    });

    it('yields no change for an empty value that Coolify returns as null', () => {
      const declared = {
        ...variablesOf(),
        DATABASE_QUERY_PASSWORD: '',
        DATABASE_QUERY_USER: '',
        GRAPHQL_TYPE_PATH: '',
      };
      const rows = rowsFor(declared).map((row) =>
        row.value === '' ? { ...row, value: null } : row,
      );

      expect(diffVariables(declared, rows).items).to.deep.equal([]);
    });

    it('updates a null row when a value is declared', () => {
      const rows = rowsFor({ ...variablesOf(), GRAPHQL_TYPE_PATH: '' }).map(
        (row) =>
          row.key === 'GRAPHQL_TYPE_PATH' ? { ...row, value: null } : row,
      );

      const diff = diffVariables(
        { ...variablesOf(), GRAPHQL_TYPE_PATH: 'src/@api/graphql.ts' },
        rows,
      );

      expect(diff.upserts.map((body) => body.key)).to.deep.equal([
        'GRAPHQL_TYPE_PATH',
      ]);
    });

    it('sends only the key whose value differs', () => {
      const applied = rowsFor(variablesOf());
      const changed = { ...variablesOf(), APP_CORS_ORIGIN: 'https://other.example.test' };

      const diff = diffVariables(changed, applied);

      expect(diff.upserts.map((body) => body.key)).to.deep.equal(['APP_CORS_ORIGIN']);
      expect(diff.items).to.have.length(1);
      expect(diff.items[0].description).to.include('APP_CORS_ORIGIN');
    });

    it('adds a key that is missing', () => {
      const diff = diffVariables({ ...variablesOf(), NEW_KEY: 'v' }, rowsFor(variablesOf()));

      expect(diff.upserts.map((body) => body.key)).to.deep.equal(['NEW_KEY']);
    });

    it('updates a variable whose flags drifted even when the value is equal', () => {
      const rows = rowsFor(variablesOf()).map((row) =>
        row.key === 'DATABASE_MIGRATE_ON_BOOT' ? { ...row, is_literal: false } : row,
      );

      expect(diffVariables(variablesOf(), rows).upserts.map((body) => body.key)).to.deep.equal([
        'DATABASE_MIGRATE_ON_BOOT',
      ]);
    });

    it('removes an undeclared key through both of its rows', () => {
      const rows = [...rowsFor(variablesOf()), ...rowsFor({ DEBUG: '1' }).map((row) => ({ ...row, uuid: `${row.uuid}-debug` }))];

      const diff = diffVariables(variablesOf(), rows);

      expect(diff.removals).to.deep.equal([{ key: 'DEBUG', uuids: ['r0-debug', 'p0-debug'] }]);
      expect(diff.items[0].description).to.include('DEBUG');
    });

    it('reports an application password that differs from the resource and PATCHes the resource value', () => {
      const rows = rowsFor({ ...variablesOf(), DATABASE_PASSWORD: 'stale-value' });

      const diff = diffVariables(variablesOf(), rows);

      expect(diff.upserts).to.have.length(1);
      expect(diff.upserts[0].key).to.equal('DATABASE_PASSWORD');
      expect(diff.upserts[0].value).to.equal(readPostgres(POSTGRES).password);
    });
  });

  describe('labels', () => {
    it('carry no bounded-context name and no value', () => {
      const secret = 'PLACEHOLDER-PG-PASSWORD';
      const rows = rowsFor({ ...variablesOf(), DATABASE_PASSWORD: 'stale-value', DEBUG: '1' });
      const labels = diffVariables(variablesOf(), rows).items.map((item) => item.description).join('\n');

      expect(labels).to.not.include(secret);
      expect(labels).to.not.include('stale-value');
      expect(findProductName(labels)).to.equal(undefined);
    });
  });
});
