/* eslint-disable camelcase -- Coolify API field names are snake_case */
import { expect } from 'chai';
import { createHash, createHmac, pbkdf2Sync } from 'node:crypto';
import { mkdirSync, mkdtempSync, readdirSync, rmSync, writeFileSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { join } from 'node:path';

import type { CiCdPort } from '../../src/deploy/ports/cicd.port.js';
import type { LoggerPort, Spinner } from '../../src/deploy/ports/logger.port.js';
import type {
  RemoteRunOptions,
  RemoteRunResult,
  RemoteShellPort,
  RemoteUploadOptions,
} from '../../src/deploy/ports/remote-shell.port.js';

import {
  CoolifyApplicationAdapter,
  type CoolifyApplicationSecrets,
} from '../../src/deploy/adapters/coolify-application.adapter.js';
import { deployKeyFromSeed } from '../../src/deploy/domain/deploy-key.js';
import { type CoolifyEnvironmentTarget } from '../../src/deploy/domain/deployment-resolver.js';
import { readOauthSource } from '../../src/deploy/domain/oauth-keys.js';
import { PREFLIGHT_PROBE_SCRIPT } from '../../src/deploy/domain/preflight.js';
import { type ReportsRoleDeclaration } from '../../src/deploy/domain/reports-role.js';
import { findProductName } from './fixtures/product-context.js';

const SESSION_TOKEN = '42|SessionTokenSecret0123456789AbCdEfGhIjKlMnOp';
const GHCR_TOKEN = 'ghp_RegistryTokenSecretValue0123456789';
const SUDO_PASSWORD = 'Sudo-Secret-Value-1!';
const PG_PASSWORD = 'GENERATED-PG-SECRET';
const REDIS_PASSWORD = 'GENERATED-REDIS-SECRET';
const PEM_PRIVATE = '-----BEGIN RSA PRIVATE KEY-----\nOAUTH-PRIVATE-SECRET\n-----END RSA PRIVATE KEY-----\n';
const PEM_PUBLIC = '-----BEGIN RSA PUBLIC KEY-----\nOAUTH-PUBLIC\n-----END RSA PUBLIC KEY-----\n';
const DECRYPTED = { APP_CORS_ORIGIN: 'https://app.example.test', MAILER_SECRET: 'MAILER-SECRET-VALUE' };

const CANDIDATE = deployKeyFromSeed(Buffer.alloc(32, 1), 'example.prod');
const OLD_KEY = deployKeyFromSeed(Buffer.alloc(32, 2), 'example.prod');
const entryLine = (publicKey: string): string =>
  `restrict,command="/usr/local/lib/catalyst/catalyst-deploy example.prod" ${publicKey}\n`;
const HOST_KEYS = 'ssh-ed25519 AAAAhostkey root@srv\nssh-rsa AAAArsa root@srv\n';

interface ApiCall {
  body: Record<string, unknown> | undefined;
  method: string;
  path: string;
}

interface Row {
  is_buildtime: boolean;
  is_literal: boolean;
  is_multiline: boolean;
  is_preview: boolean;
  is_runtime: boolean;
  key: string;
  uuid: string;
  value: string;
}

function ok(stdout = ''): RemoteRunResult {
  return { exitCode: 0, stderr: '', stdout };
}

function scramVerifier(password: string): string {
  const salt = Buffer.from('0123456789abcdef');
  const salted = pbkdf2Sync(password, salt, 4096, 32, 'sha256');
  const storedKey = createHash('sha256').update(createHmac('sha256', salted).update('Client Key').digest()).digest();
  const serverKey = createHmac('sha256', salted).update('Server Key').digest();

  return `SCRAM-SHA-256$4096:${salt.toString('base64')}$${storedKey.toString('base64')}:${serverKey.toString('base64')}`;
}

function unescapeCurl(value: string): string {
  const map: Record<string, string> = { '"': '"', '\\': '\\', n: '\n', r: '\r', t: '\t' };
  return value.replaceAll(/\\(.)/g, (_match, char: string) => map[char] ?? char);
}

/** A server that answers like the Coolify host: shell commands, and the API behind curl. */
class FakeServer implements RemoteShellPort {
  readonly api: ApiCall[] = [];
  readonly calls: Array<{ argv: string[]; kind: string; stdin?: string }> = [];
  /** The deployments of each application, as `GET /deployments/applications/{uuid}` lists them. */
  readonly deployments = new Map<string, Array<{ status: string }>>();
  deployTokenCount = 0;
  failOn: ((call: ApiCall) => boolean) | undefined;
  readonly files = new Map<string, string>();
  ghcrConfig = false;
  /** Coolify answers without an `fqdn` for an application created with no domain. */
  omitFqdn = false;
  /** What the preflight probe prints: by default the SSH user is root. */
  preflightOutput =
    '[os-release]\nID=ubuntu\nVERSION_ID="24.04"\n[nproc]\n2\n[meminfo]\nMemTotal: 4015148 kB\n[df]\nFilesystem 1024-blocks Used Available Capacity Mounted\n/dev/sda1 30298176 4879136 25402656 17% /\n[id]\n0\n[sudo]\nrc=0\n';
  /** What the next `psql` calls answer instead of the real behaviour (failure injection). */
  psqlOverride: ((stdin: string) => RemoteRunResult | undefined) | undefined;
  /** The reporting role inside the PostgreSQL container: absent until a script creates it. */
  reportsRole: undefined | { verifier: string };
  readonly resources = new Map<string, Record<string, unknown>>();
  revoked: string[] = [];
  readonly rows = new Map<string, Row[]>();
  /** `GET /servers`: only the host Coolify runs on has `is_coolify_host`. */
  servers: Array<Record<string, unknown>> = [{ is_coolify_host: true, uuid: 'serveruuid' }];
  readonly storages = new Map<string, Array<Record<string, string>>>();
  readonly tokenFiles = new Set<string>();
  private counter = 0;
  private created = false;
  private readonly environments: Array<{ name: string; projectUuid: string; uuid: string }> = [];

  private readonly projects: Array<{ name: string; uuid: string }> = [];

  /** Mutating API calls, the ones a second run must not make. */
  get writes(): ApiCall[] {
    return this.api.filter((call) => call.method !== 'GET');
  }

  kinds(): string[] {
    return this.calls.map((call) => call.kind);
  }

  async run(options: RemoteRunOptions): Promise<RemoteRunResult> {
    const { argv, stdin } = options;
    const kind = this.classify(argv);
    this.calls.push({ argv, kind, stdin });

    switch (kind) {
      case 'api': {
        return this.handleApi(argv, stdin ?? '');
      }

      case 'deploy-token': {
        this.deployTokenCount = 1;
        this.tokenFiles.add('/var/lib/catalyst-deploy/example.prod.token');
        return ok('CATALYST_OK\n');
      }

      case 'grep': {
        return { exitCode: this.ghcrConfig ? 0 : 1, stderr: '', stdout: '' };
      }

      case 'host-keys': {
        return ok(HOST_KEYS);
      }

      case 'install': {
        // The apps file is written to a temp file and renamed: the file that ends up holding the content.
        this.files.set(/mv -f \S+ (\S+)$/.exec(argv.at(-1)!)![1], stdin ?? '');
        return ok();
      }

      case 'preflight': {
        return ok(this.preflightOutput);
      }

      case 'psql': {
        return this.handlePsql(stdin ?? '');
      }

      case 'read-file': {
        const content = this.files.get(argv.at(-1)!);
        return content === undefined ? { exitCode: 3, stderr: '', stdout: '' } : ok(content);
      }

      case 'revoke': {
        this.revoked.push('42');
        return ok('1\n');
      }

      case 'session-token': {
        return ok(`TOKEN=${SESSION_TOKEN}\n`);
      }

      case 'token-count': {
        return ok(`${this.deployTokenCount}\n`);
      }

      case 'token-file': {
        return { exitCode: this.tokenFiles.has(argv.at(-1)!) ? 0 : 1, stderr: '', stdout: '' };
      }

      default: {
        // docker login
        return ok();
      }
    }
  }

  async upload(_options: RemoteUploadOptions): Promise<void> {}

  private classify(argv: string[]): string {
    const text = argv.join(' ');
    if (argv[0] === 'curl') return 'api';
    if (text.includes(PREFLIGHT_PROBE_SCRIPT)) return 'preflight';
    if (text.includes('createToken("catalyst-provision')) return 'session-token';
    if (text.includes('["deploy","read"]')) return 'deploy-token';
    if (text.includes('->count()')) return 'token-count';
    if (text.includes('->delete();')) return 'revoke';
    if (argv.includes('psql')) return 'psql';
    if (argv.includes('login')) return 'login';
    if (argv.includes('grep')) return 'grep';
    if (text.includes('/dev/stdin')) return 'install';
    if (argv.includes('test')) return 'token-file';
    if (text.includes('ssh_host_')) return 'host-keys';
    if (argv.includes('sh') && text.includes('cat -- "$1"')) return 'read-file';
    throw new Error(`Unexpected remote command: ${text.slice(0, 200)}`);
  }

  private handleApi(argv: string[], stdin: string): RemoteRunResult {
    const url = argv.at(-1)!;
    const path = url.slice(url.indexOf('/api/v1/') + '/api/v1/'.length);
    const method = /^request = "(\w+)"$/m.exec(stdin)![1];
    const data = /^data = "(.*)"$/m.exec(stdin)?.[1];
    const body = data === undefined ? undefined : (JSON.parse(unescapeCurl(data)) as Record<string, unknown>);
    const call: ApiCall = { body, method, path };
    this.api.push(call);

    if (this.failOn?.(call)) {
      return ok('{"message":"BODY-WITH-SECRET-DATA"}\n500');
    }

    const [status, payload] = this.route(call);
    return ok(`${JSON.stringify(payload)}\n${status}`);
  }

  private handlePsql(stdinWithHead: string): RemoteRunResult {
    const stdin = stdinWithHead.startsWith(`${SUDO_PASSWORD}\n`) ? stdinWithHead.slice(SUDO_PASSWORD.length + 1) : stdinWithHead;
    const override = this.psqlOverride?.(stdin);
    if (override) return override;

    if (stdin.includes('pg_authid')) {
      return ok(
        this.reportsRole
          ? `REPORTS_ROLE_STATE=present\nREPORTS_ROLE_VERIFIER=${this.reportsRole.verifier}\n`
          : 'REPORTS_ROLE_STATE=missing\nREPORTS_ROLE_VERIFIER=\n',
      );
    }

    const literal = /catalyst\.reports_verifier', '([^']*)'/.exec(stdin)?.[1];
    if (literal !== undefined) {
      this.reportsRole = { verifier: literal };
    }

    if (literal === undefined && this.reportsRole === undefined) {
      return { exitCode: 1, stderr: 'ERROR: role does not exist', stdout: '' };
    }

    const created = stdin.includes('set_config') && this.created === false;
    this.created = true;

    if (created) return ok('REPORTS_ROLE=created\n');

    return ok(literal === undefined ? 'REPORTS_ROLE=unchanged\n' : 'REPORTS_ROLE=aligned\n');
  }

  private nextUuid(prefix: string): string {
    this.counter += 1;
    return `${prefix}${String(this.counter).padStart(4, '0')}`;
  }

  private route(call: ApiCall): [number, unknown] {
    const { body, method, path } = call;
    const parts = path.split('?')[0].split('/');

    if (method === 'GET' && path === 'servers') {
      return [200, this.servers];
    }

    if (path === 'projects') {
      if (method === 'GET') return [200, this.projects];
      const project = { name: String(body!.name), uuid: this.nextUuid('proj') };
      this.projects.push(project);
      return [201, { uuid: project.uuid }];
    }

    if (parts[0] === 'projects' && parts[2] === 'environments') {
      if (method === 'GET') {
        return [200, this.environments.filter((env) => env.projectUuid === parts[1])];
      }

      const env = { name: String(body!.name), projectUuid: parts[1], uuid: this.nextUuid('env') };
      this.environments.push(env);
      return [201, { uuid: env.uuid }];
    }

    if (parts[0] === 'projects' && parts.length === 3) {
      const listOf = (kind: string): unknown[] =>
        [...this.resources.values()].filter((resource) => resource.kind === kind);
      return [
        200,
        {
          applications: listOf('application'),
          name: parts[2],
          postgresqls: listOf('postgresql'),
          redis: listOf('redis'),
        },
      ];
    }

    if (method === 'POST' && path === 'databases/postgresql') {
      const uuid = this.nextUuid('pg');
      this.resources.set(uuid, {
        kind: 'postgresql',
        name: body!.name,
        postgres_db: body!.postgres_db,
        postgres_password: body!.postgres_password,
        postgres_user: body!.postgres_user,
        uuid,
      });
      return [201, { uuid }];
    }

    if (method === 'POST' && path === 'databases/redis') {
      const uuid = this.nextUuid('redis');
      this.resources.set(uuid, {
        internal_db_url: `redis://default:${String(body!.redis_password)}@${uuid}:6379/0`,
        kind: 'redis',
        name: body!.name,
        uuid,
      });
      return [201, { uuid }];
    }

    if (method === 'GET' && parts[0] === 'databases') {
      return [200, this.resources.get(parts[1])];
    }

    if (method === 'POST' && path === 'applications/dockerimage') {
      const uuid = this.nextUuid('app');
      this.resources.set(uuid, {
        docker_registry_image_name: body!.docker_registry_image_name,
        docker_registry_image_tag: body!.docker_registry_image_tag,
        // The measured shape of a generated domain: plain HTTP, the application uuid, the server's public IPv4.
        fqdn: this.omitFqdn ? undefined : body!.domains ?? `http://${uuid}.203.0.113.10.sslip.io`,
        health_check_enabled: body!.health_check_enabled,
        health_check_path: body!.health_check_path,
        health_check_port: body!.health_check_port,
        kind: 'application',
        last_online_at: null,
        name: body!.name,
        ports_exposes: body!.ports_exposes,
        status: 'exited',
        uuid,
      });
      return [201, { uuid }];
    }

    if (method === 'GET' && parts[0] === 'deployments' && parts[1] === 'applications') {
      const list = this.deployments.get(parts[2]) ?? [];
      return [200, { count: list.length, deployments: list }];
    }

    if (parts[0] === 'applications' && parts.length === 2) {
      const app = this.resources.get(parts[1])!;
      if (method === 'PATCH') {
        const { domains, ...rest } = body!;
        Object.assign(app, rest, domains === undefined ? {} : { fqdn: domains });
        return [200, { uuid: parts[1] }];
      }

      return [200, app];
    }

    if (parts[0] === 'applications' && parts[2] === 'storages') {
      const list = this.storages.get(parts[1]) ?? [];
      if (method === 'POST') {
        list.push({ mount_path: String(body!.mount_path), name: `${parts[1]}-${String(body!.name)}` });
        this.storages.set(parts[1], list);
        return [201, {}];
      }

      return [200, { file_storages: [], persistent_storages: list }];
    }

    if (parts[0] === 'applications' && parts[2] === 'envs') {
      const rows = this.rows.get(parts[1]) ?? [];
      this.rows.set(parts[1], rows);

      if (method === 'GET') return [200, rows];

      if (method === 'DELETE') {
        this.rows.set(parts[1], rows.filter((row) => row.uuid !== parts[3]));
        return [200, { message: 'Environment variable deleted.' }];
      }

      for (const item of (body!.data as Array<Omit<Row, 'is_preview' | 'uuid'>>)) {
        for (const preview of [false, true]) {
          const existing = rows.find((row) => row.key === item.key && row.is_preview === preview);
          const next = { ...item, is_preview: preview, value: item.value.replace(/\n+$/, '') };
          if (existing) Object.assign(existing, next);
          else rows.push({ ...next, uuid: this.nextUuid('row') });
        }
      }

      return [201, []];
    }

    throw new Error(`Unexpected API call: ${method} ${path}`);
  }
}

class FakeCiCd implements CiCdPort {
  readonly calls: Array<{ kind: string; payload: unknown }> = [];
  readonly lookups: string[] = [];
  runners: Array<{ id: number; name: string }> = [];
  secrets = new Set<string>();
  variables: Record<string, string> = {};

  async createRunnerRegistrationToken(): Promise<string> {
    throw new Error('the application layer never requests a registration token');
  }

  async deleteRunner(params: { id: number; repo: string }): Promise<void> {
    this.calls.push({ kind: 'deleteRunner', payload: params });
    this.runners = this.runners.filter((runner) => runner.id !== params.id);
  }

  async deleteVariables(params: { names: string[]; repo: string }): Promise<void> {
    this.calls.push({ kind: 'deleteVariables', payload: params });
    for (const name of params.names) delete this.variables[name];
  }

  async findRunnerByName(params: {
    name: string;
    repo: string;
  }): Promise<undefined | { id: number; name: string }> {
    // A read, like listVariables: `calls` holds the writes only, `lookups` every runner API read.
    this.lookups.push(params.name);
    return this.runners.find((runner) => runner.name === params.name);
  }

  async listSecretNames(): Promise<string[]> {
    return [...this.secrets];
  }

  async listVariables(): Promise<Record<string, string>> {
    return { ...this.variables };
  }

  async setSecrets(params: { repo: string; secrets: Record<string, string> }): Promise<void> {
    this.calls.push({ kind: 'setSecrets', payload: params });
    for (const name of Object.keys(params.secrets)) this.secrets.add(name);
  }

  async setVariables(params: { repo: string; variables: Record<string, string> }): Promise<void> {
    this.calls.push({ kind: 'setVariables', payload: params });
    Object.assign(this.variables, params.variables);
  }

  async verifyAuth(): Promise<void> {}
}

class RecordingLogger implements LoggerPort {
  readonly lines: string[] = [];
  readonly logFilePath = '/dev/null';

  error(message: string): void {
    this.lines.push(message);
  }

  header(title: string): void {
    this.lines.push(title);
  }

  info(message: string): void {
    this.lines.push(message);
  }

  logError(): void {}

  step(text: string): Spinner {
    this.lines.push(text);
    return {
      fail: (message) => this.lines.push(message),
      succeed: (message) => this.lines.push(message),
      warn: (message) => this.lines.push(message),
    };
  }

  success(message: string): void {
    this.lines.push(message);
  }

  warn(message: string): void {
    this.lines.push(message);
  }
}

function makeTarget(): CoolifyEnvironmentTarget {
  return {
    back: {
      database: { name: 'prod_db', type: 'postgresql', user: 'prod_user' },
      dir: 'backend',
      dnsZone: undefined,
      domain: 'api.example.test',
      dotEnvEnc: '.env.prod.enc',
      image: 'ghcr.io/example-org/example/backend',
      redis: true,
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
    server: { host: '203.0.113.10', port: 2222, privateKeyPath: '/k', user: 'ops' },
    source: 'main',
  };
}

interface Rig {
  adapter: CoolifyApplicationAdapter;
  cicd: FakeCiCd;
  logger: RecordingLogger;
  server: FakeServer;
}

function arrange(
  options: {
    decrypted?: Record<string, string>;
    ghcrToken?: string | undefined;
    oauth?: CoolifyApplicationSecrets['oauth'] extends Map<string, infer V> ? V : never;
    reportsRole?: ReportsRoleDeclaration;
    server?: FakeServer;
    sudoPassword?: string | undefined;
  } = {},
): Rig {
  const server = options.server ?? new FakeServer();
  const cicd = new FakeCiCd();
  const logger = new RecordingLogger();
  let passwords = 0;
  const secrets: CoolifyApplicationSecrets = {
    deployKeys: new Map([
      ['prod', { fingerprint: CANDIDATE.fingerprint, privateKey: CANDIDATE.privateKey }],
    ]),
    ghcrToken: 'ghcrToken' in options ? options.ghcrToken : GHCR_TOKEN,
    oauth: new Map([['prod', options.oauth ?? { privateKey: PEM_PRIVATE, publicKey: PEM_PUBLIC }]]),
    reportsRole: options.reportsRole ? new Map([['prod', options.reportsRole]]) : undefined,
    runtime: new Map([['prod', options.decrypted ?? DECRYPTED]]),
    sudoPassword: 'sudoPassword' in options ? options.sudoPassword : SUDO_PASSWORD,
  };
  const adapter = new CoolifyApplicationAdapter({
    cicd,
    logger,
    randomPassword: () => ['', PG_PASSWORD, REDIS_PASSWORD][++passwords] ?? 'EXTRA',
    remoteShell: server,
    secrets,
    async sleep() {},
  });

  // The platform step wrote the candidate as the server's entry (a rotation).
  server.files.set('/var/lib/catalyst-deploy/.ssh/authorized_keys', entryLine(CANDIDATE.publicKey));

  return { adapter, cicd, logger, server };
}

function everything(rig: Rig): string {
  return JSON.stringify([rig.cicd.calls, rig.logger.lines]);
}

async function rejection(promise: Promise<unknown>): Promise<string> {
  try {
    await promise;
  } catch (error) {
    return (error as Error).message;
  }

  throw new Error('Expected the promise to reject');
}

function backendOf(server: FakeServer): Record<string, unknown> {
  return [...server.resources.values()].find((resource) => resource.name === 'prod-backend')!;
}

const psqlCalls = (server: FakeServer): Array<{ argv: string[]; kind: string; stdin?: string }> =>
  server.calls.filter((call) => call.kind === 'psql');

describe('CoolifyApplicationAdapter', () => {
  it('follows the order of the design: session, registry, project, databases, applications, variables, trigger, revoke', async () => {
    const { adapter, server } = arrange();

    await adapter.ensureApplications(makeTarget());

    const at = (needle: (call: (typeof server.calls)[number]) => boolean): number =>
      server.calls.findIndex((call) => needle(call));
    const api = (method: string, path: RegExp) => (call: (typeof server.calls)[number]) =>
      call.kind === 'api' &&
      path.test(call.argv.at(-1)!) &&
      method === /request = "(\w+)"/.exec(call.stdin ?? '')?.[1];
    const order = [
      at((call) => call.kind === 'preflight'),
      at((call) => call.kind === 'session-token'),
      at((call) => call.kind === 'login'),
      at(api('POST', /\/projects$/)),
      at(api('POST', /\/databases\/postgresql$/)),
      at(api('POST', /\/databases\/redis$/)),
      at(api('POST', /\/applications\/dockerimage$/)),
      at(api('PATCH', /\/envs\/bulk$/)),
      at((call) => call.kind === 'deploy-token'),
      at((call) => call.kind === 'revoke'),
    ];

    expect(order.every((index) => index >= 0), JSON.stringify(order)).to.equal(true);
    expect([...order].sort((a, b) => a - b)).to.deep.equal(order);
  });

  it('stops before any API call when sudo asks for a password and none was given, never sending "undefined"', async () => {
    const server = new FakeServer();
    server.preflightOutput = server.preflightOutput.replace('[id]\n0\n[sudo]\nrc=0\n', '[id]\n1000\n[sudo]\nrc=1\nsudo: a password is required\n');
    const { adapter } = arrange({ server, sudoPassword: undefined });

    const message = await rejection(adapter.ensureApplications(makeTarget()));

    expect(message).to.include('CATALYST_SUDO_PASSWORD');
    expect(server.kinds()).to.deep.equal(['preflight']);
    expect(JSON.stringify(server.calls)).to.not.include('undefined');
  });

  it('creates the resources from the declarations and reports them by name', async () => {
    const { adapter, server } = arrange();

    const result = await adapter.ensureApplications(makeTarget());

    const names = [...server.resources.values()].map((resource) => resource.name);
    expect(names).to.have.members(['prod-postgres', 'prod-redis', 'prod-backend', 'prod-frontend']);
    expect(result.changed.map((item) => item.description)).to.include.members([
      'created project example',
      'created environment prod',
      'created database prod-postgres',
      'created database prod-redis',
      'created application prod-backend',
      'created application prod-frontend',
    ]);
    expect(result.appliesAtNextDeployment).to.deep.equal([]);
  });

  it('returns the backend and PostgreSQL uuids for the backups', async () => {
    const { adapter, server } = arrange();

    const result = await adapter.ensureApplications(makeTarget());

    const uuidOf = (name: string): string =>
      [...server.resources.values()].find((resource) => resource.name === name)!.uuid as string;
    expect(result.resources).to.deep.equal({
      backendUuid: uuidOf('prod-backend'),
      postgresUuid: uuidOf('prod-postgres'),
    });
  });

  it('returns no PostgreSQL uuid when the environment declares no database', async () => {
    const { adapter, server } = arrange();
    const target = makeTarget();
    target.back.database = undefined;

    const result = await adapter.ensureApplications(target);

    const backend = [...server.resources.values()].find((resource) => resource.name === 'prod-backend')!;
    expect(result.resources).to.deep.equal({ backendUuid: backend.uuid });
    expect(result.resources).to.not.have.property('postgresUuid');
  });

  it('returns the same uuids on a second run', async () => {
    const { adapter } = arrange();

    const first = await adapter.ensureApplications(makeTarget());
    const second = await adapter.ensureApplications(makeTarget());

    expect(second.resources).to.deep.equal(first.resources);
  });

  it('sends the generated database passwords only in the create bodies', async () => {
    const { adapter, server } = arrange();

    await adapter.ensureApplications(makeTarget());

    const pg = server.api.find((call) => call.path === 'databases/postgresql')!;
    const redis = server.api.find((call) => call.path === 'databases/redis')!;
    expect(pg.body!.postgres_password).to.equal(PG_PASSWORD);
    expect(redis.body!.redis_password).to.equal(REDIS_PASSWORD);
    const backendId = [...server.resources.values()].find((resource) => resource.name === 'prod-backend')!.uuid as string;
    const rows = server.rows.get(backendId)!.filter((row) => !row.is_preview);
    expect(rows.find((row) => row.key === 'DATABASE_PASSWORD')!.value).to.equal(PG_PASSWORD);
    expect(rows.find((row) => row.key === 'REDIS_PASSWORD')!.value).to.equal(REDIS_PASSWORD);
  });

  it('leaves the backend holding exactly the union of the decrypted and derived variables', async () => {
    const { adapter, server } = arrange();

    await adapter.ensureApplications(makeTarget());

    const backendId = [...server.resources.values()].find((resource) => resource.name === 'prod-backend')!.uuid as string;
    const keys = server.rows.get(backendId)!.filter((row) => !row.is_preview).map((row) => row.key);
    expect(keys).to.have.members([
      'APP_CORS_ORIGIN',
      'MAILER_SECRET',
      'OAUTH_PRIVATE_KEY',
      'OAUTH_PUBLIC_KEY',
      'DATABASE_HOST',
      'DATABASE_PASSWORD',
      'DATABASE_PORT',
      'DATABASE_SCHEMA',
      'DATABASE_USER',
      'REDIS_HOST',
      'REDIS_PASSWORD',
      'REDIS_PORT',
    ]);
  });

  describe('OAuth keys missing on the laptop', () => {
    const MISSING_PATHS = ['/proj/backend/oauth-private.prod.key', '/proj/backend/oauth-public.prod.key'];
    const GENERATED = { privateKey: 'GENERATED-PRIVATE-SECRET', publicKey: 'GENERATED-PUBLIC' };

    function missing(): { generate: () => typeof GENERATED; generated: () => number; source: { missing: { generate: () => typeof GENERATED; paths: string[] } } } {
      let calls = 0;
      const generate = () => {
        calls += 1;
        return GENERATED;
      };

      return { generate, generated: () => calls, source: { missing: { generate, paths: MISSING_PATHS } } };
    }

    const oauthValue = (server: FakeServer, key: string): string | null | undefined => {
      const backendId = backendOf(server).uuid as string;
      return server.rows.get(backendId)?.find((row) => !row.is_preview && row.key === key)?.value;
    };

    it('refuses when the backend already holds the private key: no write, no variable changed, no secret in the error', async () => {
      const server = new FakeServer();
      await arrange({ server }).adapter.ensureApplications(makeTarget());
      const before = JSON.stringify(server.rows.get(backendOf(server).uuid as string));
      const bulkBefore = server.api.filter((call) => call.path.endsWith('/envs/bulk')).length;
      const local = missing();
      const rig = arrange({ oauth: local.source, server });

      const message = await rejection(rig.adapter.ensureApplications(makeTarget()));

      expect(message).to.include(MISSING_PATHS[0]).and.to.include(MISSING_PATHS[1]);
      expect(message).to.match(/checkout|copy/);
      expect(message).to.include('Do not create them with "catalyst keys --env prod"');
      expect(message).to.include('do not exist');
      expect(message).to.not.include(PEM_PRIVATE.trim().split('\n')[1]);
      expect(message).to.not.include('GENERATED-PRIVATE-SECRET');
      expect(local.generated()).to.equal(0);
      expect(server.api.filter((call) => call.path.endsWith('/envs/bulk'))).to.have.length(bulkBefore);
      expect(JSON.stringify(server.rows.get(backendOf(server).uuid as string))).to.equal(before);
      expect(server.kinds()).to.include('revoke');
    });

    it('refuses, writing no file, when only other pairs are on disk: another environment, unsuffixed, or outside .keys', async () => {
      const dir = mkdtempSync(join(tmpdir(), 'adapter-oauth-'));
      try {
        const keys = join(dir, '.keys');
        mkdirSync(keys);
        const others = ['oauth-private.key', 'oauth-private.quality.key', 'oauth-public.key', 'oauth-public.quality.key'];
        for (const name of others) writeFileSync(join(keys, name), 'OTHER');
        const outside = ['.keys', 'oauth-private.prod.key', 'oauth-public.prod.key'];
        for (const name of outside.slice(1)) writeFileSync(join(dir, name), 'OUTSIDE');
        const server = new FakeServer();
        await arrange({ server }).adapter.ensureApplications(makeTarget());
        const before = JSON.stringify(server.rows.get(backendOf(server).uuid as string));

        const message = await rejection(
          arrange({ oauth: readOauthSource(dir, 'prod'), server }).adapter.ensureApplications(makeTarget()),
        );

        expect(message).to.include(join(keys, 'oauth-private.prod.key')).and.to.include(join(keys, 'oauth-public.prod.key'));
        expect(readdirSync(keys).sort()).to.deep.equal(others);
        expect(readdirSync(dir).sort()).to.deep.equal(outside);
        expect(JSON.stringify(server.rows.get(backendOf(server).uuid as string))).to.equal(before);
      } finally {
        rmSync(dir, { force: true, recursive: true });
      }
    });

    it('refuses when the private key row exists with a null value: nothing is generated', async () => {
      const server = new FakeServer();
      await arrange({ server }).adapter.ensureApplications(makeTarget());
      for (const row of server.rows.get(backendOf(server).uuid as string) ?? []) {
        if (!row.is_preview && row.key === 'OAUTH_PRIVATE_KEY') row.value = null as unknown as string;
      }

      const local = missing();
      await rejection(arrange({ oauth: local.source, server }).adapter.ensureApplications(makeTarget()));

      expect(local.generated()).to.equal(0);
    });

    it('names only the path that is actually missing', async () => {
      const server = new FakeServer();
      await arrange({ server }).adapter.ensureApplications(makeTarget());
      const source = { missing: { generate: () => GENERATED, paths: [MISSING_PATHS[1]] } };

      const message = await rejection(arrange({ oauth: source, server }).adapter.ensureApplications(makeTarget()));

      expect(message).to.include(MISSING_PATHS[1]).and.to.not.include(MISSING_PATHS[0]);
      expect(message).to.not.include(' and /proj');
      expect(message).to.include('does not exist');
    });

    it('generates and uploads the pair when the backend holds no OAuth key yet', async () => {
      const server = new FakeServer();
      const local = missing();
      const rig = arrange({ oauth: local.source, server });

      await rig.adapter.ensureApplications(makeTarget());

      expect(local.generated()).to.equal(1);
      expect(oauthValue(server, 'OAUTH_PRIVATE_KEY')).to.equal(GENERATED.privateKey);
      expect(oauthValue(server, 'OAUTH_PUBLIC_KEY')).to.equal(GENERATED.publicKey);
    });

    it('still uploads local keys over the remote ones (deliberate rotation)', async () => {
      const server = new FakeServer();
      await arrange({ oauth: { privateKey: 'OLD-PRIVATE', publicKey: 'OLD-PUBLIC' }, server }).adapter.ensureApplications(makeTarget());

      await arrange({ server }).adapter.ensureApplications(makeTarget());

      expect(oauthValue(server, 'OAUTH_PRIVATE_KEY')).to.equal(PEM_PRIVATE.replace(/\n+$/, ''));
    });
  });

  describe('session token', () => {
    it('is revoked once the run succeeded', async () => {
      const { adapter, server } = arrange();

      await adapter.ensureApplications(makeTarget());

      expect(server.kinds().filter((kind) => kind === 'revoke')).to.have.length(1);
      expect(server.kinds().at(-1)).to.equal('revoke');
    });

    it('is revoked when a step throws, and the error carries no response body', async () => {
      const { adapter, logger, server } = arrange();
      server.failOn = (call) => call.path === 'projects' && call.method === 'POST';

      const message = await rejection(adapter.ensureApplications(makeTarget()));

      expect(server.kinds()).to.include('revoke');
      expect(message).to.include('POST projects');
      expect(message).to.not.include('BODY-WITH-SECRET-DATA');
      expect(logger.lines.join('\n')).to.not.include('BODY-WITH-SECRET-DATA');
    });

    it('is never in an argument list', async () => {
      const { adapter, server } = arrange();

      await adapter.ensureApplications(makeTarget());

      for (const call of server.calls) {
        expect(call.argv.join(' '), call.kind).to.not.include('SessionTokenSecret');
      }
    });

    it('fails the run when the revoke does not report one deleted row', async () => {
      const rig = arrange();
      const original = rig.server.run.bind(rig.server);
      rig.server.run = async (options) => {
        const result = await original(options);
        return options.argv.join(' ').includes('where("id"') ? ok('0\n') : result;
      };

      const message = await rejection(rig.adapter.ensureApplications(makeTarget()));

      expect(message).to.include('revoke');
    });
  });

  describe('registry credential', () => {
    it('logs in with the token on stdin and never in argv', async () => {
      const { adapter, server } = arrange();

      await adapter.ensureApplications(makeTarget());

      const login = server.calls.find((call) => call.kind === 'login')!;
      expect(login.argv).to.include('--password-stdin');
      expect(login.argv.join(' ')).to.not.include(GHCR_TOKEN);
      expect(login.stdin).to.include(GHCR_TOKEN);
      expect(server.calls.filter((call) => call.argv.join(' ').includes(GHCR_TOKEN))).to.deep.equal([]);
    });

    it('does not log in without the token when the server already has a ghcr.io credential', async () => {
      const { adapter, server } = arrange({ ghcrToken: undefined });
      server.ghcrConfig = true;

      await adapter.ensureApplications(makeTarget());

      expect(server.kinds()).to.not.include('login');
    });

    it('names CATALYST_GHCR_TOKEN when there is neither the token nor a stored credential', async () => {
      const { adapter, server } = arrange({ ghcrToken: undefined });

      const message = await rejection(adapter.ensureApplications(makeTarget()));

      expect(message).to.include('CATALYST_GHCR_TOKEN');
      expect(server.kinds()).to.include('revoke');
    });
  });

  describe('deploy trigger', () => {
    it('issues a deploy token only when the Coolify token or its server file is missing', async () => {
      const { adapter, server } = arrange();

      await adapter.ensureApplications(makeTarget());
      await adapter.ensureApplications(makeTarget());

      expect(server.kinds().filter((kind) => kind === 'deploy-token')).to.have.length(1);

      server.deployTokenCount = 0;
      await adapter.ensureApplications(makeTarget());
      expect(server.kinds().filter((kind) => kind === 'deploy-token')).to.have.length(2);

      server.tokenFiles.clear();
      await adapter.ensureApplications(makeTarget());
      expect(server.kinds().filter((kind) => kind === 'deploy-token')).to.have.length(3);
    });

    it('fails when the deploy token pipe does not report its marker', async () => {
      const rig = arrange();
      const original = rig.server.run.bind(rig.server);
      rig.server.run = async (options) =>
        options.argv.join(' ').includes('["deploy","read"]') ? ok('') : original(options);

      const message = await rejection(rig.adapter.ensureApplications(makeTarget()));

      expect(message).to.include('deploy token');
    });

    it('writes the apps file only when it differs, with the uuids of the applications', async () => {
      const { adapter, server } = arrange();

      await adapter.ensureApplications(makeTarget());
      const first = server.calls.filter((call) => call.kind === 'install');
      await adapter.ensureApplications(makeTarget());
      const second = server.calls.filter((call) => call.kind === 'install');

      expect(first).to.have.length(1);
      expect(first[0].argv.at(-1)).to.match(/mv -f \S+ \/var\/lib\/catalyst-deploy\/example.prod.apps$/);
      expect(first[0].stdin).to.match(/^BACKEND_UUID=app\d+\nFRONTEND_UUID=app\d+\n$/);
      expect(second).to.have.length(1);
    });

    it("leaves another project's apps file, token file and entry alone, and works on its own identity", async () => {
      const server = new FakeServer();
      const betaKey = deployKeyFromSeed(Buffer.alloc(32, 9), 'beta.prod');
      const betaEntry = `restrict,command="/usr/local/lib/catalyst/catalyst-deploy beta.prod" ${betaKey.publicKey}\n`;
      const betaApps = 'BACKEND_UUID=betaback\nFRONTEND_UUID=betafront\n';
      server.files.set('/var/lib/catalyst-deploy/beta.prod.apps', betaApps);
      server.tokenFiles.add('/var/lib/catalyst-deploy/beta.prod.token');
      const rig = arrange({ server });
      server.files.set(
        '/var/lib/catalyst-deploy/.ssh/authorized_keys',
        `${betaEntry}${entryLine(CANDIDATE.publicKey)}`,
      );

      await rig.adapter.ensureApplications(makeTarget());

      expect(server.files.get('/var/lib/catalyst-deploy/beta.prod.apps')).to.equal(betaApps);
      expect(server.files.get('/var/lib/catalyst-deploy/example.prod.apps')).to.match(/^BACKEND_UUID=/);
      const written = server.calls.map((call) => call.argv.join(' ')).filter((text) => text.includes('mv -f'));
      expect(written.every((text) => !text.includes('beta.prod'))).to.equal(true);
      expect(rig.cicd.variables.PROD_DEPLOY_SSH_KEY_FINGERPRINT).to.equal(CANDIDATE.fingerprint);
    });

    it('never puts any token in a CiCdPort call or in a log line', async () => {
      const rig = arrange();

      await rig.adapter.ensureApplications(makeTarget());

      for (const token of [SESSION_TOKEN, '42|SessionTokenSecret', GHCR_TOKEN, SUDO_PASSWORD]) {
        expect(everything(rig), token).to.not.include(token);
      }
    });
  });

  describe('GitHub secret and variables', () => {
    it('sends a rotated candidate private key only to setSecrets, then sets the fingerprint', async () => {
      const rig = arrange();

      await rig.adapter.ensureApplications(makeTarget());

      const secrets = rig.cicd.calls.filter((call) => call.kind === 'setSecrets');
      expect(secrets).to.have.length(1);
      expect((secrets[0].payload as { secrets: Record<string, string> }).secrets).to.deep.equal({
        PROD_DEPLOY_SSH_KEY: CANDIDATE.privateKey,
      });
      const withKey = rig.cicd.calls.filter((call) => JSON.stringify(call.payload).includes('OPENSSH PRIVATE KEY'));
      expect(withKey.map((call) => call.kind)).to.deep.equal(['setSecrets']);
      const fingerprintCall = rig.cicd.calls.findIndex(
        (call) => call.kind === 'setVariables' && JSON.stringify(call.payload).includes('PROD_DEPLOY_SSH_KEY_FINGERPRINT'),
      );
      expect(fingerprintCall).to.be.greaterThan(rig.cicd.calls.findIndex((call) => call.kind === 'setSecrets'));
      expect(rig.cicd.variables.PROD_DEPLOY_SSH_KEY_FINGERPRINT).to.equal(CANDIDATE.fingerprint);
      expect(rig.logger.lines.join('\n')).to.not.include('OPENSSH PRIVATE KEY');
    });

    it('keeps the key when the server entry is not the candidate', async () => {
      const rig = arrange();
      rig.server.files.set('/var/lib/catalyst-deploy/.ssh/authorized_keys', entryLine(OLD_KEY.publicKey));
      rig.cicd.secrets.add('PROD_DEPLOY_SSH_KEY');
      rig.cicd.variables.PROD_DEPLOY_SSH_KEY_FINGERPRINT = OLD_KEY.fingerprint;

      await rig.adapter.ensureApplications(makeTarget());

      expect(rig.cicd.calls.filter((call) => call.kind === 'setSecrets')).to.deep.equal([]);
      expect(JSON.stringify(rig.cicd.calls)).to.not.include('PROD_DEPLOY_SSH_KEY_FINGERPRINT');
      expect(JSON.stringify(rig.cicd.calls)).to.not.include(CANDIDATE.fingerprint);
    });

    it('fails when the server has no entry for the environment', async () => {
      const rig = arrange();
      rig.server.files.delete('/var/lib/catalyst-deploy/.ssh/authorized_keys');

      const message = await rejection(rig.adapter.ensureApplications(makeTarget()));

      expect(message).to.include('prod');
      expect(message).to.include('deploy key');
    });

    it('sets the host, port, known_hosts and front configuration variables', async () => {
      const rig = arrange();

      await rig.adapter.ensureApplications(makeTarget());

      expect(rig.cicd.variables).to.deep.include({
        PROD_DEPLOY_SSH_HOST: '203.0.113.10',
        PROD_DEPLOY_SSH_KNOWN_HOSTS:
          '[203.0.113.10]:2222 ssh-ed25519 AAAAhostkey\n[203.0.113.10]:2222 ssh-rsa AAAArsa',
        PROD_DEPLOY_SSH_PORT: '2222',
        PROD_FRONT_ENV_CONFIGURATION: 'prod',
      });
    });

    it('sets a variable only when it differs', async () => {
      const rig = arrange();
      await rig.adapter.ensureApplications(makeTarget());
      rig.cicd.calls.length = 0;
      rig.cicd.variables.PROD_DEPLOY_SSH_PORT = '22';

      await rig.adapter.ensureApplications(makeTarget());

      const variableCalls = rig.cicd.calls.filter((call) => call.kind === 'setVariables');
      expect(variableCalls).to.have.length(1);
      expect((variableCalls[0].payload as { variables: Record<string, string> }).variables).to.deep.equal({
        PROD_DEPLOY_SSH_PORT: '2222',
      });
    });
  });

  describe('deploy runner', () => {
    const RUNNER_VARIABLE = 'PROD_DEPLOY_RUNNER';
    const RUNNER_VALUE = '["self-hosted","example-prod"]';
    const runnerTarget = (): CoolifyEnvironmentTarget => ({ ...makeTarget(), runner: true });
    const writes = (rig: Rig, kind: string) => rig.cicd.calls.filter((call) => call.kind === kind);

    it('sets the runner variable to the self-hosted label list of the project and environment', async () => {
      const rig = arrange();

      const result = await rig.adapter.ensureApplications(runnerTarget());

      expect(rig.cicd.variables[RUNNER_VARIABLE]).to.equal(RUNNER_VALUE);
      expect(result.changed.map((item) => item.description)).to.include(`set variable ${RUNNER_VARIABLE}`);
    });

    it('rewrites nothing and reports nothing when the variable already holds the value', async () => {
      const rig = arrange();
      await rig.adapter.ensureApplications(runnerTarget());
      rig.cicd.calls.length = 0;

      const result = await rig.adapter.ensureApplications(runnerTarget());

      expect(result.changed).to.deep.equal([]);
      expect(rig.cicd.calls).to.deep.equal([]);
    });

    it('rewrites only the runner variable when it differs', async () => {
      const rig = arrange();
      await rig.adapter.ensureApplications(runnerTarget());
      rig.cicd.calls.length = 0;
      rig.cicd.variables[RUNNER_VARIABLE] = '["self-hosted","other"]';

      await rig.adapter.ensureApplications(runnerTarget());

      expect(writes(rig, 'setVariables').map((call) => call.payload)).to.deep.equal([
        { repo: 'example-org/example', variables: { [RUNNER_VARIABLE]: RUNNER_VALUE } },
      ]);
    });

    it('deregisters the registered runner and deletes the variable when the environment declares none', async () => {
      const rig = arrange();
      rig.cicd.runners = [
        { id: 7, name: 'example-prod' },
        { id: 8, name: 'example-dev' },
      ];
      rig.cicd.variables[RUNNER_VARIABLE] = RUNNER_VALUE;

      const result = await rig.adapter.ensureApplications(makeTarget());

      expect(rig.cicd.runners).to.deep.equal([{ id: 8, name: 'example-dev' }]);
      expect(rig.cicd.variables).to.not.have.property(RUNNER_VARIABLE);
      expect(writes(rig, 'deleteRunner').map((call) => call.payload)).to.deep.equal([
        { id: 7, repo: 'example-org/example' },
      ]);
      expect(writes(rig, 'deleteVariables').map((call) => call.payload)).to.deep.equal([
        { names: [RUNNER_VARIABLE], repo: 'example-org/example' },
      ]);
      expect(result.changed.map((item) => item.description)).to.include.members([
        `deleted variable ${RUNNER_VARIABLE}`,
        'deregistered runner example-prod',
      ]);
    });

    it('deletes the variable last: it is the marker that a runner may exist, so a failure mid-way is retried', async () => {
      const rig = arrange();
      rig.cicd.runners = [{ id: 7, name: 'example-prod' }];
      rig.cicd.variables[RUNNER_VARIABLE] = RUNNER_VALUE;

      await rig.adapter.ensureApplications(makeTarget());

      const removals = rig.cicd.calls
        .map((call) => call.kind)
        .filter((kind) => kind === 'deleteRunner' || kind === 'deleteVariables');
      expect(removals).to.deep.equal(['deleteRunner', 'deleteVariables']);
    });

    it('keeps the variable, to retry on the next run, when the runner cannot be deregistered', async () => {
      const rig = arrange();
      rig.cicd.runners = [{ id: 7, name: 'example-prod' }];
      rig.cicd.variables[RUNNER_VARIABLE] = RUNNER_VALUE;
      rig.cicd.deleteRunner = async () => {
        throw new Error('gh CLI error: HTTP 403');
      };

      await rejection(rig.adapter.ensureApplications(makeTarget()));

      expect(rig.cicd.variables[RUNNER_VARIABLE]).to.equal(RUNNER_VALUE);
    });

    it('calls no runner API at all when the variable is absent, even if a runner of that name exists', async () => {
      const rig = arrange();
      rig.cicd.runners = [{ id: 7, name: 'example-prod' }];

      const result = await rig.adapter.ensureApplications(makeTarget());

      expect(rig.cicd.lookups).to.deep.equal([]);
      expect(writes(rig, 'deleteRunner')).to.deep.equal([]);
      expect(writes(rig, 'deleteVariables')).to.deep.equal([]);
      expect(rig.cicd.runners).to.have.length(1);
      expect(result.changed.map((item) => item.description).join('\n')).to.not.match(/runner/i);
    });

    it('deletes only the variable when it is present and no runner is registered', async () => {
      const rig = arrange();
      rig.cicd.variables[RUNNER_VARIABLE] = RUNNER_VALUE;

      const result = await rig.adapter.ensureApplications(makeTarget());

      expect(rig.cicd.lookups).to.deep.equal(['example-prod']);
      expect(writes(rig, 'deleteRunner')).to.deep.equal([]);
      expect(writes(rig, 'deleteVariables')).to.have.length(1);
      expect(result.changed.map((item) => item.description)).to.include(`deleted variable ${RUNNER_VARIABLE}`);
    });

    it('calls nothing and reports nothing when the environment declares none and none exists', async () => {
      const rig = arrange();
      await rig.adapter.ensureApplications(makeTarget());
      rig.cicd.calls.length = 0;

      const result = await rig.adapter.ensureApplications(makeTarget());

      expect(rig.cicd.calls).to.deep.equal([]);
      expect(result.changed).to.deep.equal([]);
    });

    it('never touches the runner variable or the runners of another environment', async () => {
      const rig = arrange();
      rig.cicd.runners = [{ id: 9, name: 'example-dev' }];
      rig.cicd.variables.DEV_DEPLOY_RUNNER = '["self-hosted","example-dev"]';

      await rig.adapter.ensureApplications(makeTarget());

      expect(rig.cicd.runners).to.have.length(1);
      expect(rig.cicd.variables.DEV_DEPLOY_RUNNER).to.equal('["self-hosted","example-dev"]');
    });
  });

  describe('idempotence', () => {
    it('reports zero items and writes nothing on a second run against the applied state', async () => {
      const rig = arrange();
      await rig.adapter.ensureApplications(makeTarget());
      const writesBefore = rig.server.writes.length;
      rig.cicd.calls.length = 0;
      const installsBefore = rig.server.calls.filter((call) => call.kind === 'install').length;

      const result = await rig.adapter.ensureApplications(makeTarget());

      expect(result.changed).to.deep.equal([]);
      expect(result.appliesAtNextDeployment).to.deep.equal([]);
      expect(rig.server.writes).to.have.length(writesBefore);
      expect(rig.cicd.calls).to.deep.equal([]);
      expect(rig.server.calls.filter((call) => call.kind === 'install')).to.have.length(installsBefore);
    });

    it('re-reads a database password from the resource instead of generating a new one', async () => {
      const rig = arrange();
      await rig.adapter.ensureApplications(makeTarget());

      await rig.adapter.ensureApplications(makeTarget());

      expect(rig.server.api.filter((call) => call.path.startsWith('databases/') && call.method === 'POST')).to.have.length(2);
      const postgres = [...rig.server.resources.values()].find((resource) => resource.kind === 'postgresql')!;
      const password = rig.server.rows
        .get(backendOf(rig.server).uuid as string)!
        .find((row) => row.key === 'DATABASE_PASSWORD' && !row.is_preview)?.value;
      expect(password).to.equal(postgres.postgres_password);
    });

    it('removes a variable added by hand and reports it', async () => {
      const rig = arrange();
      await rig.adapter.ensureApplications(makeTarget());
      const backendId = [...rig.server.resources.values()].find((resource) => resource.name === 'prod-backend')!.uuid as string;
      const template = rig.server.rows.get(backendId)![0];
      rig.server.rows.get(backendId)!.push(
        { ...template, key: 'DEBUG', uuid: 'hand-1', value: '1' },
        { ...template, is_preview: true, key: 'DEBUG', uuid: 'hand-2', value: '1' },
      );

      const result = await rig.adapter.ensureApplications(makeTarget());

      expect(result.changed.map((item) => item.description)).to.deep.equal(['variable DEBUG removed']);
      expect(rig.server.rows.get(backendId)!.some((row) => row.key === 'DEBUG')).to.equal(false);
    });

    it('PATCHes a drifted application field, and a domain change', async () => {
      const rig = arrange();
      await rig.adapter.ensureApplications(makeTarget());
      const target = makeTarget();
      target.front.domain = 'new.example.test';

      const result = await rig.adapter.ensureApplications(target);

      expect(result.changed.map((item) => item.description)).to.deep.equal([
        'updated application prod-frontend: domains',
      ]);
    });

    it('writes DATABASE_SCHEMA and DATABASE_USER as the existing resource holds them', async () => {
      // A declaration that differs from the resource is an error, so here the two agree and this
      // asserts the variable equals the RESOURCE field; that the value is read from the resource
      // rather than the declaration is pinned by the desired-state unit test (distinct values).
      const rig = arrange();
      await rig.adapter.ensureApplications(makeTarget());
      const postgres = [...rig.server.resources.values()].find((resource) => resource.kind === 'postgresql')!;
      const backendId = backendOf(rig.server).uuid as string;
      const value = (key: string): string | undefined =>
        rig.server.rows.get(backendId)!.find((row) => row.key === key && !row.is_preview)?.value;

      expect(value('DATABASE_SCHEMA')).to.equal(postgres.postgres_db);
      expect(value('DATABASE_USER')).to.equal(postgres.postgres_user);
    });

    it('stops, naming the environment, both values and the remedy, when the declared database name or user differs from the resource', async () => {
      const rig = arrange();
      await rig.adapter.ensureApplications(makeTarget());
      rig.server.api.length = 0;
      const target = makeTarget();
      target.back.database = { name: 'other_db', type: 'postgresql', user: 'other_user' };

      const message = await rejection(rig.adapter.ensureApplications(target));

      expect(message).to.include('prod');
      for (const value of ['prod_db', 'prod_user', 'other_db', 'other_user']) {
        expect(message).to.include(value);
      }

      expect(message).to.match(/delete the database/i);
      expect(rig.server.api.filter((call) => call.method !== 'GET')).to.deep.equal([]);
    });

    it('stops with the remedy when a port differs on an existing application', async () => {
      const rig = arrange();
      await rig.adapter.ensureApplications(makeTarget());
      const backend = [...rig.server.resources.values()].find((resource) => resource.name === 'prod-backend')!;
      backend.ports_exposes = '8080';

      const message = await rejection(rig.adapter.ensureApplications(makeTarget()));

      expect(message).to.include('prod-backend');
      expect(message).to.match(/delete the application/i);
      expect(rig.server.kinds().at(-1)).to.equal('revoke');
    });
  });

  describe('configuration of a deployed application', () => {
    const CHANGED = { ...DECRYPTED, APP_CORS_ORIGIN: 'https://other.example.test' };

    it('is flagged when the variables of a backend with a finished deployment change', async () => {
      const rig = arrange();
      await rig.adapter.ensureApplications(makeTarget());
      rig.server.deployments.set(backendOf(rig.server).uuid as string, [{ status: 'finished' }]);

      const unchanged = await rig.adapter.ensureApplications(makeTarget());
      expect(unchanged.appliesAtNextDeployment).to.deep.equal([]);

      const second = await arrange({ decrypted: CHANGED, server: rig.server }).adapter.ensureApplications(makeTarget());

      expect(second.appliesAtNextDeployment).to.deep.equal(['backend']);
      expect(
        second.changed.filter((item) => item.area === 'application').map((item) => item.description),
      ).to.deep.equal(['variable APP_CORS_ORIGIN updated']);
    });

    it('is flagged, per application, when the domain of a deployed frontend changes', async () => {
      const rig = arrange();
      await rig.adapter.ensureApplications(makeTarget());
      const frontend = [...rig.server.resources.values()].find((resource) => resource.name === 'prod-frontend')!;
      rig.server.deployments.set(frontend.uuid as string, [{ status: 'finished' }]);
      const target = makeTarget();
      target.front.domain = 'new.example.test';

      const result = await rig.adapter.ensureApplications(target);

      expect(result.appliesAtNextDeployment).to.deep.equal(['frontend']);
    });

    it('is flagged for the backend when only its domain changes on a deployed backend', async () => {
      const rig = arrange();
      await rig.adapter.ensureApplications(makeTarget());
      rig.server.deployments.set(backendOf(rig.server).uuid as string, [{ status: 'finished' }]);
      const target = makeTarget();
      target.back.domain = 'api-new.example.test';

      const result = await rig.adapter.ensureApplications(target);

      expect(result.changed.map((item) => item.description)).to.deep.equal(['updated application prod-backend: domains']);
      expect(result.appliesAtNextDeployment).to.deep.equal(['backend']);
      expect(result.appliesOnlyByPush).to.deep.equal([]);
    });

    it('does not say push-only for a deployed frontend whose env_configuration did not change', async () => {
      const rig = arrange();
      await rig.adapter.ensureApplications(makeTarget());
      const frontend = [...rig.server.resources.values()].find((resource) => resource.name === 'prod-frontend')!;
      rig.server.deployments.set(frontend.uuid as string, [{ status: 'finished' }]);
      const target = makeTarget();
      target.front.domain = 'new.example.test';

      const result = await rig.adapter.ensureApplications(target);

      expect(result.appliesAtNextDeployment).to.deep.equal(['frontend']);
      expect(result.appliesOnlyByPush).to.deep.equal([]);
    });

    it('flags a deployed frontend whose env_configuration changes, and says only a push applies it', async () => {
      const rig = arrange();
      await rig.adapter.ensureApplications(makeTarget());
      const frontend = [...rig.server.resources.values()].find((resource) => resource.name === 'prod-frontend')!;
      rig.server.deployments.set(frontend.uuid as string, [{ status: 'finished' }]);
      const target = makeTarget();
      target.front.envConfiguration = 'qa';

      const result = await rig.adapter.ensureApplications(target);

      expect(rig.cicd.variables.PROD_FRONT_ENV_CONFIGURATION).to.equal('qa');
      expect(result.appliesAtNextDeployment).to.deep.equal(['frontend']);
      expect(result.appliesOnlyByPush).to.deep.equal(['frontend']);
    });

    it('does not flag a frontend that was never deployed when its env_configuration changes', async () => {
      const rig = arrange();
      await rig.adapter.ensureApplications(makeTarget());
      const target = makeTarget();
      target.front.envConfiguration = 'qa';

      const result = await rig.adapter.ensureApplications(target);

      expect(result.appliesAtNextDeployment).to.deep.equal([]);
      expect(result.appliesOnlyByPush).to.deep.equal([]);
    });

    it('is not flagged for a domain change on a frontend that was never deployed', async () => {
      const rig = arrange();
      await rig.adapter.ensureApplications(makeTarget());
      const target = makeTarget();
      target.front.domain = 'new.example.test';

      const result = await rig.adapter.ensureApplications(target);

      expect(result.appliesAtNextDeployment).to.deep.equal([]);
    });

    it('is not flagged for a backend that was never deployed, whatever last_online_at says', async () => {
      const rig = arrange();
      await rig.adapter.ensureApplications(makeTarget());
      // The shape measured on a real server: exited, never deployed, and a last_online_at set by Coolify.
      Object.assign(backendOf(rig.server), { last_online_at: '2026-10-16 08:29:43', status: 'exited' });

      const result = await arrange({ decrypted: CHANGED, server: rig.server }).adapter.ensureApplications(makeTarget());

      expect(result.changed.some((item) => item.description === 'variable APP_CORS_ORIGIN updated')).to.equal(true);
      expect(result.appliesAtNextDeployment).to.deep.equal([]);
    });

    it('is not flagged when every deployment of the backend failed', async () => {
      const rig = arrange();
      await rig.adapter.ensureApplications(makeTarget());
      rig.server.deployments.set(backendOf(rig.server).uuid as string, [{ status: 'failed' }]);

      const result = await arrange({ decrypted: CHANGED, server: rig.server }).adapter.ensureApplications(makeTarget());

      expect(result.appliesAtNextDeployment).to.deep.equal([]);
    });

    it('asks for the deployments only when a variable changed', async () => {
      const rig = arrange();
      await rig.adapter.ensureApplications(makeTarget());
      rig.server.api.length = 0;

      await rig.adapter.ensureApplications(makeTarget());

      expect(rig.server.api.some((call) => call.path.startsWith('deployments/'))).to.equal(false);
    });
  });

  describe('what Coolify must return', () => {
    it('fails when no server is the Coolify host, instead of using the first one', async () => {
      const rig = arrange();
      rig.server.servers = [{ is_coolify_host: false, uuid: 'other-server' }];

      const message = await rejection(rig.adapter.ensureApplications(makeTarget()));

      expect(message).to.include('Coolify host');
      expect(rig.server.api.filter((call) => call.method === 'POST')).to.deep.equal([]);
    });

    it('fails when a generated domain comes back with no fqdn (created application)', async () => {
      const rig = arrange();
      rig.server.omitFqdn = true;
      const target = makeTarget();
      target.back.domain = undefined;
      target.front.domain = undefined;

      const message = await rejection(rig.adapter.ensureApplications(target));

      expect(message).to.include('prod-backend');
      expect(message).to.include('fqdn');
    });

    it('fails when a generated domain comes back with no fqdn (existing application)', async () => {
      const rig = arrange();
      const target = makeTarget();
      target.back.domain = undefined;
      target.front.domain = undefined;
      await rig.adapter.ensureApplications(target);
      backendOf(rig.server).fqdn = undefined;

      const message = await rejection(rig.adapter.ensureApplications(target));

      expect(message).to.include('prod-backend');
      expect(message).to.include('fqdn');
    });
  });

  describe('public URLs', () => {
    it('are https://<domain> when the domains are declared', async () => {
      const { adapter } = arrange();

      const result = await adapter.ensureApplications(makeTarget());

      expect(result.urls).to.deep.equal({
        backend: 'https://api.example.test',
        frontend: 'https://app.example.test',
      });
    });

    it('are the http sslip.io domains Coolify generates when no domain is declared', async () => {
      const { adapter } = arrange();
      const target = makeTarget();
      target.back.domain = undefined;
      target.front.domain = undefined;

      const first = await adapter.ensureApplications(target);
      const second = await adapter.ensureApplications(target);

      expect(first.urls.backend).to.match(/^http:\/\/[\w-]+\.203\.0\.113\.10\.sslip\.io$/);
      expect(first.urls.frontend).to.match(/^http:\/\/[\w-]+\.203\.0\.113\.10\.sslip\.io$/);
      expect(first.urls.frontend).to.not.equal(first.urls.backend);
      expect(second.urls).to.deep.equal(first.urls);
    });
  });

  describe('labels', () => {
    it('carry no bounded-context name and no secret', async () => {
      const rig = arrange();

      const result = await rig.adapter.ensureApplications(makeTarget());

      const labels = result.changed.map((item) => `${item.area} ${item.description}`).join('\n');
      expect(findProductName(labels)).to.equal(undefined);
      for (const secret of [PG_PASSWORD, REDIS_PASSWORD, PEM_PRIVATE, 'MAILER-SECRET-VALUE']) {
        expect(labels).to.not.include(secret);
      }
    });
  });

describe('reporting role', () => {
  const ROLE_PASSWORD = String.raw`Reports-Secret'1\$catalyst$`;
  const declaration: ReportsRoleDeclaration = { password: ROLE_PASSWORD, user: 'reports_ro' };

  it('runs no role SQL when the environment declares no reporting role', async () => {
    const { adapter, server } = arrange();

    await adapter.ensureApplications(makeTarget());

    expect(psqlCalls(server)).to.have.length(0);
  });

  it('creates the role inside the PostgreSQL container, after the database exists, and reports it once', async () => {
    const { adapter, server } = arrange({ reportsRole: declaration });

    const result = await adapter.ensureApplications(makeTarget());

    const calls = psqlCalls(server);
    expect(calls).to.have.length(2);
    const pgUuid = [...server.resources.values()].find((resource) => resource.kind === 'postgresql')!.uuid as string;
    const sudoPrefix = calls[0].argv.slice(0, calls[0].argv.indexOf('docker'));
    expect(calls[1].argv.slice(sudoPrefix.length)).to.deep.equal([
      'docker', 'exec', '-i', pgUuid, 'psql', '-X', '-q', '-t', '-A', '-v', 'ON_ERROR_STOP=1',
      '--username=prod_user', '--dbname=prod_db',
    ]);
    expect(calls[1].stdin).to.include('GRANT SELECT ON ALL TABLES IN SCHEMA public');
    expect(calls[1].stdin).to.include('ALTER DEFAULT PRIVILEGES FOR ROLE %I IN SCHEMA public GRANT SELECT ON TABLES TO %I');
    expect(result.changed.filter((item) => item.description.includes('reports_ro'))).to.deep.equal([
      { area: 'database', description: 'created read-only role reports_ro' },
    ]);
    // One timeline: every API call and SSH command is in `server.calls`, in the order it ran.
    const readDatabase = server.calls.findIndex(
      (call) => call.kind === 'api' && call.argv.at(-1)!.endsWith(`/databases/${pgUuid}`),
    );
    const firstPsql = server.calls.findIndex((call) => call.kind === 'psql');
    expect(readDatabase).to.be.greaterThan(-1);
    expect(firstPsql).to.be.greaterThan(readDatabase);
  });

  it('never sends the plaintext password, only its SCRAM verifier on stdin of the apply step', async () => {
    const { adapter, logger, server } = arrange({ reportsRole: declaration });

    const result = await adapter.ensureApplications(makeTarget());

    const calls = psqlCalls(server);
    expect(calls[0].stdin).to.not.include(ROLE_PASSWORD);
    expect(calls[1].stdin).to.not.include(ROLE_PASSWORD);
    expect(calls[1].stdin).to.include('SCRAM-SHA-256$4096:');
    for (const call of server.calls) {
      expect(call.argv.join(' ')).to.not.include('Reports-Secret');
    }

    expect(JSON.stringify([result, logger.lines])).to.not.include('Reports-Secret');
  });

  it('reports nothing and does not resend the password on a second run', async () => {
    const rig = arrange({ reportsRole: declaration });
    await rig.adapter.ensureApplications(makeTarget());
    const before = psqlCalls(rig.server).length;

    const result = await rig.adapter.ensureApplications(makeTarget());

    expect(result.changed).to.deep.equal([]);
    const calls = psqlCalls(rig.server).slice(before);
    expect(calls).to.have.length(2);
    expect(calls[1].stdin).to.not.include('Reports-Secret');
    expect(calls[1].stdin).to.not.include("set_config('catalyst.reports_verifier'");
  });

  it('realigns a drifted password and reports the role as aligned', async () => {
    const rig = arrange({ reportsRole: declaration });
    await rig.adapter.ensureApplications(makeTarget());
    rig.server.reportsRole = { verifier: scramVerifier('something else') };

    const result = await rig.adapter.ensureApplications(makeTarget());

    expect(result.changed).to.deep.equal([{ area: 'database', description: 'aligned read-only role reports_ro' }]);
  });

  it('waits for a database container that is not ready yet', async () => {
    const rig = arrange({ reportsRole: declaration });
    let failures = 2;
    rig.server.psqlOverride = () =>
      failures-- > 0 ? { exitCode: 1, stderr: 'Error response from daemon: No such container', stdout: '' } : undefined;

    await rig.adapter.ensureApplications(makeTarget());

    expect(rig.server.reportsRole).to.not.equal(undefined);
  });

  it('fails with the first ERROR line of stderr, truncated, naming the role', async () => {
    const rig = arrange({ reportsRole: declaration });
    rig.server.psqlOverride = (stdin) =>
      stdin.includes('DO $catalyst$')
        ? { exitCode: 3, stderr: `psql: warning\nERROR: boom ${'x'.repeat(500)}\nCONTEXT: second`, stdout: '' }
        : undefined;

    const message = await rejection(rig.adapter.ensureApplications(makeTarget()));

    expect(message).to.include('reports_ro');
    expect(message).to.include('ERROR: boom');
    expect(message).to.not.include('CONTEXT');
    expect(message.length).to.be.lessThan(600);
    expect(rig.server.revoked).to.have.length(1);
  });

  it('retries only while the container is starting', async () => {
    const rig = arrange({ reportsRole: declaration });
    const starting = [
      'Error response from daemon: No such container: x',
      'Error response from daemon: container x is not running',
      'psql: error: connection to server on socket "/var/run/postgresql/.s.PGSQL.5432" failed: No such file or directory',
      'psql: error: connection refused',
      'FATAL:  the database system is starting up',
    ];
    for (const stderr of starting) {
      let failed = false;
      rig.server.psqlOverride = () => {
        if (failed) return;
        failed = true;
        return { exitCode: 1, stderr, stdout: '' };
      };

      // eslint-disable-next-line no-await-in-loop -- one run per stderr shape, sequential on purpose
      await rig.adapter.ensureApplications(makeTarget());
    }

    expect(rig.server.reportsRole).to.not.equal(undefined);
  });

  it('fails on the first attempt with a permanent error', async () => {
    const rig = arrange({ reportsRole: declaration });
    rig.server.psqlOverride = () => ({ exitCode: 2, stderr: 'psql: error: FATAL:  role "x" does not exist', stdout: '' });

    const message = await rejection(rig.adapter.ensureApplications(makeTarget()));

    expect(psqlCalls(rig.server)).to.have.length(1);
    expect(message).to.include('does not exist');
  });

  it('reports the line that carries the error, not a leading warning', async () => {
    const rig = arrange({ reportsRole: declaration });
    rig.server.psqlOverride = () => ({
      exitCode: 2,
      stderr: 'WARNING: something harmless\npsql: error: connection failed: FATAL:  role "x" does not exist',
      stdout: '',
    });

    const message = await rejection(rig.adapter.ensureApplications(makeTarget()));

    expect(message).to.include('role "x" does not exist');
    expect(message).to.not.include('harmless');
  });

  it('fails when the apply step exits 0 without the marker', async () => {
    const rig = arrange({ reportsRole: declaration });
    rig.server.psqlOverride = (stdin) => (stdin.includes('DO $catalyst$') ? ok('nothing useful\n') : undefined);

    const message = await rejection(rig.adapter.ensureApplications(makeTarget()));

    expect(message).to.match(/marker/);
  });
});
});
