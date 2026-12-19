import { expect } from 'chai';

import type { DnsLookup } from '../../src/deploy/domain/admin-email-domain.ts';
import type { BackupDestination } from '../../src/deploy/domain/backup-declaration.ts';
import type { DeployKeyEntry } from '../../src/deploy/domain/deploy-key.ts';
import type {
  CoolifyEnvironmentTarget,
  CoolifyServerTarget,
} from '../../src/deploy/domain/deployment-resolver.ts';
import type { DnsRecordResult, DnsRecordType } from '../../src/deploy/domain/model.ts';
import type { TcpProbe } from '../../src/deploy/domain/port-probe.ts';
import type { ApplicationPort, ApplicationResources, ApplicationResult } from '../../src/deploy/ports/application.port.ts';
import type { BackupCopy, BackupPort } from '../../src/deploy/ports/backup.port.ts';
import type { DnsPort } from '../../src/deploy/ports/dns.port.ts';
import type { LoggerPort, Spinner } from '../../src/deploy/ports/logger.port.ts';
import type {
  AuditOptions,
  EnsureOptions,
  PlatformAudit,
  PlatformItem,
  PlatformPort,
  PlatformResult,
} from '../../src/deploy/ports/platform.port.ts';
import type {
  RemoteRunOptions,
  RemoteRunResult,
  RemoteShellPort,
  RemoteUploadOptions,
} from '../../src/deploy/ports/remote-shell.port.ts';

import { type ProvisionRun, ProvisionService } from '../../src/deploy/services/provision.service.ts';

function target(host: string, email = 'ops@avvale.com'): CoolifyServerTarget {
  return {
    admin: { email, username: 'admin' },
    automaticReboot: '04:00',
    coolifyVersion: '4.4.6',
    dockerAddressPool: '172.30.0.0/16',
    environments: [],
    host,
    port: 22,
    privateKeyPath: '/home/dev/.ssh/project.pem',
    user: 'root',
  };
}

const NO_RECORD = Object.assign(new Error('queryMx ENODATA'), { code: 'ENODATA' });

const events: string[] = [];

class FakeBackups implements BackupPort {
  readonly ensured: Array<{ environment: string; resources: ApplicationResources }> = [];
  failures = new Map<string, Error>();
  readonly items = new Map<string, PlatformItem[]>();
  readonly last = new Map<string, BackupCopy | undefined>();
  readonly lastFailures = new Map<string, Error>();
  readonly lastRead: string[] = [];

  async ensureBackups(target: CoolifyEnvironmentTarget, resources: ApplicationResources): Promise<PlatformItem[]> {
    events.push(`backups ${target.name}`);
    this.ensured.push({ environment: target.name, resources });
    const failure = this.failures.get(target.name);
    if (failure) {
      throw failure;
    }

    return this.items.get(target.name) ?? [];
  }

  async lastSuccess(target: CoolifyEnvironmentTarget): Promise<BackupCopy | undefined> {
    events.push(`last ${target.name}`);
    this.lastRead.push(target.name);
    const failure = this.lastFailures.get(target.name);
    if (failure) {
      throw failure;
    }

    return this.last.get(target.name);
  }

  async listCopies(): Promise<BackupCopy[]> {
    throw new Error('unused');
  }

  async restoreCopy(): Promise<void> {
    throw new Error('unused');
  }

  async runBackup(): Promise<{ id: string }> {
    throw new Error('unused');
  }
}

const fakeBackups = new FakeBackups();
const declaresBackups = (environment: CoolifyEnvironmentTarget): CoolifyEnvironmentTarget => ({
  ...environment,
  backups: { contents: 'files', retentionDays: 30, schedule: 'daily' },
});

class FakeApplications implements ApplicationPort {
  readonly ensured: Array<{ environment: string; host: string }> = [];
  failures = new Map<string, Error>();
  results = new Map<string, ApplicationResult>();

  async ensureApplications(target: CoolifyEnvironmentTarget): Promise<ApplicationResult> {
    events.push(`apps ${target.name}`);
    this.ensured.push({ environment: target.name, host: target.server.host });
    const failure = this.failures.get(target.name);
    if (failure) {
      throw failure;
    }

    return (
      this.results.get(target.name) ?? {
        appliesAtNextDeployment: [],
        appliesOnlyByPush: [],
        changed: [],
        resources: { backendUuid: 'backend1' },
        urls: { backend: `https://api.${target.name}.test`, frontend: `https://app.${target.name}.test` },
      }
    );
  }
}

class FakeDns implements DnsPort {
  actions = new Map<string, DnsRecordResult['action']>();
  readonly calls: Array<{ domain: string; type: string; value: string; zone: string }> = [];

  async upsertRecord(params: { domain: string; type: DnsRecordType; value: string; zone: string }): Promise<DnsRecordResult> {
    events.push(`dns ${params.domain}`);
    this.calls.push(params);

    return { action: this.actions.get(params.domain) ?? 'created', domain: params.domain, recordType: params.type, value: params.value };
  }
}

const applications = new FakeApplications();
const dns = new FakeDns();

/** The run of a default provision: keeps every current entry, no DNS provider, no changes. */
function runOf(overrides: Partial<ProvisionRun> & { dns?: DnsPort; dnsProvider?: 'ionos' } = {}): ProvisionRun {
  return {
    applications,
    backups: fakeBackups,
    chooseDeployKeys: (_server, current) => current,
    fullUpgrade: false,
    ...overrides,
  } as ProvisionRun;
}

class FakePlatform implements PlatformPort {
  readonly audited: string[] = [];
  readonly auditOptions: Array<AuditOptions | undefined> = [];
  auditResults = new Map<string, PlatformAudit>();
  readonly ensured: string[] = [];
  readonly ensureOptions: Array<EnsureOptions | undefined> = [];
  ensureResults = new Map<string, PlatformResult>();
  failures = new Map<string, Error>();
  /** What each server's entries file holds, by host. */
  serverKeys = new Map<string, DeployKeyEntry[]>();

  async auditPlatform(
    server: CoolifyServerTarget,
    options?: AuditOptions,
  ): Promise<PlatformAudit> {
    events.push('audit');
    this.auditOptions.push(options);
    this.audited.push(server.host);
    const failure = this.failures.get(server.host);
    if (failure) {
      throw failure;
    }

    return this.auditResults.get(server.host) ?? { drifted: [] };
  }

  async ensurePlatform(
    server: CoolifyServerTarget,
    options?: EnsureOptions,
  ): Promise<PlatformResult> {
    events.push('ensure');
    this.ensured.push(server.host);
    this.ensureOptions.push(options);
    const failure = this.failures.get(server.host);
    if (failure) {
      throw failure;
    }

    return this.ensureResults.get(server.host) ?? { changed: [] };
  }

  async readDeployKeys(server: CoolifyServerTarget): Promise<DeployKeyEntry[]> {
    events.push('read keys');
    return this.serverKeys.get(server.host) ?? [];
  }
}

class FakeRemoteShell implements RemoteShellPort {
  result: RemoteRunResult = { exitCode: 0, stderr: '', stdout: '' };
  readonly runs: RemoteRunOptions[] = [];

  async run(options: RemoteRunOptions): Promise<RemoteRunResult> {
    this.runs.push(options);
    return this.result;
  }

  async upload(_options: RemoteUploadOptions): Promise<void> {}
}

const silentSpinner: Spinner = { fail() {}, succeed() {}, warn() {} };

class RecordingLogger implements LoggerPort {
  readonly infos: string[] = [];
  readonly logFilePath = '/dev/null';
  readonly successes: string[] = [];
  readonly warnings: string[] = [];

  error(): void {}
  header(): void {}
  info(message: string): void {
    this.infos.push(message);
  }

  logError(): void {}
  step(): Spinner {
    return silentSpinner;
  }

  success(message: string): void {
    this.successes.push(message);
  }
  warn(message: string): void {
    this.warnings.push(message);
  }
}

function lookupOf(records: {
  a?: string[];
  aaaa?: string[];
  mx?: Array<{ exchange: string; priority: number }>;
}): DnsLookup & { calls: number } {
  const lookup = {
    calls: 0,
    async resolve4(): Promise<string[]> {
      lookup.calls++;
      if (!records.a) throw NO_RECORD;
      return records.a;
    },
    async resolve6(): Promise<string[]> {
      lookup.calls++;
      if (!records.aaaa) throw NO_RECORD;
      return records.aaaa;
    },
    async resolveMx(): Promise<Array<{ exchange: string; priority: number }>> {
      lookup.calls++;
      if (!records.mx) throw NO_RECORD;
      return records.mx;
    },
  };
  return lookup;
}

interface Setup {
  logger: RecordingLogger;
  platform: FakePlatform;
  service: ProvisionService;
  shell: FakeRemoteShell;
}

function arrange(
  options: {
    adminPasswordSet?: boolean;
    dns?: DnsLookup;
    open?: number[];
  } = {},
): Setup {
  events.length = 0;
  applications.ensured.length = 0;
  applications.failures.clear();
  applications.results.clear();
  dns.calls.length = 0;
  dns.actions.clear();
  fakeBackups.ensured.length = 0;
  fakeBackups.failures.clear();
  fakeBackups.items.clear();
  fakeBackups.last.clear();
  fakeBackups.lastFailures.clear();
  fakeBackups.lastRead.length = 0;
  const platform = new FakePlatform();
  const shell = new FakeRemoteShell();
  const logger = new RecordingLogger();
  const open = options.open ?? [22];
  const probe: TcpProbe = async (_host, port) => open.includes(port);
  const service = new ProvisionService(
    { backups: fakeBackups, logger, platform, remoteShell: shell },
    {
      adminPasswordSet: options.adminPasswordSet ?? false,
      dnsLookup: options.dns ?? lookupOf({ mx: [{ exchange: 'mail.avvale.com', priority: 10 }] }),
      tcpProbe: probe,
    },
  );

  return { logger, platform, service, shell };
}

/** The post-SSH-change access probes: `true` is the only command of that check. */
function accessChecks(shell: FakeRemoteShell): RemoteRunOptions[] {
  return shell.runs.filter((run) => run.argv[0] === 'true');
}

async function rejection(promise: Promise<unknown>): Promise<string> {
  try {
    await promise;
  } catch (error) {
    return (error as Error).message;
  }

  throw new Error('Expected the promise to reject');
}

const PROD_KEY: DeployKeyEntry = {
  identity: 'alpha.prod',
  publicKey: 'ssh-ed25519 AAAAC3NzaC1lZDI1NTE5AAAAIHm1Vi6P5lT5QHixEuipi6eQH4U65pW catalyst-deploy-alpha.prod',
};
const DEV_KEY: DeployKeyEntry = {
  identity: 'alpha.dev',
  publicKey: 'ssh-ed25519 AAAAC3NzaC1lZDI1NTE5AAAAIAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAA catalyst-deploy-alpha.dev',
};

function envTarget(
  name: string,
  host: string,
  domains: { back?: string; front?: string; zone?: string } = {},
): CoolifyEnvironmentTarget {
  return {
    back: {
      database: undefined,
      dir: 'backend',
      dnsZone: domains.zone,
      domain: domains.back,
      dotEnvEnc: `.env.${name}.enc`,
      image: 'ghcr.io/o/p/backend',
      redis: false,
    },
    front: {
      dnsZone: domains.zone,
      domain: domains.front,
      envConfiguration: name,
      image: 'ghcr.io/o/p/frontend',
    },
    name,
    project: { name: 'p', repo: 'o/p' },
    runner: false,
    server: { host, port: 22, privateKeyPath: '/k', user: 'root' },
    source: 'main',
  };
}

function withEnvironments(host: string, environments: CoolifyEnvironmentTarget[]): CoolifyServerTarget {
  return { ...target(host), environments };
}

describe('ProvisionService', () => {
  describe('application layer', () => {
    const HOST = '203.0.113.10';

    it('ensures the applications of each environment after the platform of its server, in order', async () => {
      const { service } = arrange();

      await service.provision(
        [withEnvironments(HOST, [envTarget('dev', HOST), envTarget('prod', HOST)])],
        runOf(),
      );

      expect(events.filter((event) => event === 'ensure' || event.startsWith('apps'))).to.deep.equal([
        'ensure',
        'apps dev',
        'apps prod',
      ]);
    });

    it('runs the whole layer of a server before the next server', async () => {
      const { service } = arrange();

      await service.provision(
        [
          withEnvironments('203.0.113.10', [envTarget('dev', '203.0.113.10')]),
          withEnvironments('203.0.113.11', [envTarget('prod', '203.0.113.11')]),
        ],
        runOf(),
      );

      expect(events.filter((event) => event === 'ensure' || event.startsWith('apps'))).to.deep.equal([
        'ensure',
        'apps dev',
        'ensure',
        'apps prod',
      ]);
    });

    it('prints the public URL of each application', async () => {
      const { logger, service } = arrange();

      await service.provision([withEnvironments(HOST, [envTarget('prod', HOST)])], runOf());

      const output = logger.infos.join('\n');
      expect(output).to.include('prod backend: https://api.prod.test');
      expect(output).to.include('prod frontend: https://app.prod.test');
    });

    it('stops at a failing environment, naming the environment and the server', async () => {
      const { service } = arrange();
      applications.failures.set('dev', new Error('the API refused'));

      const message = await rejection(
        service.provision(
          [withEnvironments(HOST, [envTarget('dev', HOST), envTarget('prod', HOST)])],
          runOf(),
        ),
      );

      expect(message).to.include(HOST);
      expect(message).to.include('environment dev');
      expect(message).to.include('the API refused');
      expect(applications.ensured.map((entry) => entry.environment)).to.deep.equal(['dev']);
    });

    it('summarizes the changed items per layer', async () => {
      const { logger, platform, service } = arrange();
      platform.ensureResults.set(HOST, { changed: [{ area: 'firewall', description: 'Allow routed HTTP' }] });
      applications.results.set('prod', {
        appliesAtNextDeployment: [],
        appliesOnlyByPush: [],
        changed: [{ area: 'application', description: 'created application prod-backend' }],
        resources: { backendUuid: 'backend1' },
        urls: { backend: 'https://b', frontend: 'https://f' },
      });
      const lines = logger.successes;

      await service.provision([withEnvironments(HOST, [envTarget('prod', HOST)])], runOf());

      expect(lines.some((line) => line.includes('1 item(s) changed') && line.includes('firewall'))).to.equal(true);
      expect(
        lines.some((line) => line.includes('prod: 1 application item(s) changed') && line.includes('created application prod-backend')),
      ).to.equal(true);
    });

    it('prints the "applies at the next deploy" line only when a deployed configuration changed', async () => {
      const { logger, service } = arrange();
      applications.results.set('prod', {
        appliesAtNextDeployment: ['backend'],
        appliesOnlyByPush: [],
        changed: [{ area: 'application', description: 'variable X updated' }],
        resources: { backendUuid: 'backend1' },
        urls: { backend: 'https://b', frontend: 'https://f' },
      });

      await service.provision(
        [withEnvironments(HOST, [envTarget('dev', HOST), envTarget('prod', HOST)])],
        runOf(),
      );

      const output = logger.infos.join('\n');
      expect(output).to.include('prod-backend');
      expect(output).to.not.include('dev-backend');
      expect(output).to.not.include('prod-frontend');
    });

    it('names env_configuration and says only a push applies it, with no dashboard remedy for that application', async () => {
      const { logger, service } = arrange();
      applications.results.set('prod', {
        appliesAtNextDeployment: ['backend', 'frontend'],
        appliesOnlyByPush: ['frontend'],
        changed: [{ area: 'github', description: 'set variable PROD_FRONT_ENV_CONFIGURATION' }],
        resources: { backendUuid: 'backend1' },
        urls: { backend: 'https://b', frontend: 'https://f' },
      });

      await service.provision([withEnvironments(HOST, [envTarget('prod', HOST)])], runOf());

      const lines = logger.infos.filter((message) => message.startsWith('Configuration changed'));
      const frontend = lines.find((line) => line.includes('prod-frontend'))!;
      expect(frontend).to.include('env_configuration');
      expect(frontend).to.include('built into the image');
      expect(frontend).to.include('only a push to environments/prod that changes frontend/');
      expect(frontend).to.match(/not a (Coolify )?dashboard redeploy/);
      expect(frontend).to.not.match(/or a redeploy from the Coolify dashboard/);
      const backend = lines.find((line) => line.includes('prod-backend'))!;
      expect(backend).to.include('Coolify dashboard');
      expect(backend).to.not.include('prod-frontend');
    });

    it('names what applies the change: the next deployment of each application, not a deploy command', async () => {
      const { logger, service } = arrange();
      applications.results.set('prod', {
        appliesAtNextDeployment: ['backend', 'frontend'],
        appliesOnlyByPush: [],
        changed: [{ area: 'application', description: 'updated application prod-frontend: domains' }],
        resources: { backendUuid: 'backend1' },
        urls: { backend: 'https://b', frontend: 'https://f' },
      });

      await service.provision([withEnvironments(HOST, [envTarget('prod', HOST)])], runOf());

      const line = logger.infos.find((message) => message.startsWith('Configuration changed'))!;
      expect(line).to.include('prod-backend and prod-frontend');
      expect(line).to.include('environments/prod');
      expect(line).to.include('backend/');
      expect(line).to.include('frontend/');
      expect(line).to.include('Coolify dashboard');
      expect(line).to.not.include('catalyst deploy');
    });

    describe('DNS', () => {
      it('case 1: upserts one A record per target with a domain, before ensureApplications', async () => {
        const { service } = arrange();
        const env = envTarget('prod', HOST, { back: 'api.example.com', front: 'app.example.com', zone: 'example.com' });

        await service.provision([withEnvironments(HOST, [env])], runOf({ dns, dnsProvider: 'ionos' }));

        expect(dns.calls).to.deep.equal([
          { domain: 'api.example.com', type: 'A', value: HOST, zone: 'example.com' },
          { domain: 'app.example.com', type: 'A', value: HOST, zone: 'example.com' },
        ]);
        expect(events.filter((event) => event.startsWith('dns') || event.startsWith('apps'))).to.deep.equal([
          'dns api.example.com',
          'dns app.example.com',
          'apps prod',
        ]);
      });

      it('case 1: calls the DNS port only for a target that declares a domain', async () => {
        const { service } = arrange();

        await service.provision(
          [withEnvironments(HOST, [envTarget('prod', HOST, { back: 'api.example.com', zone: 'example.com' })])],
          runOf({ dns, dnsProvider: 'ionos' }),
        );

        expect(dns.calls.map((call) => call.domain)).to.deep.equal(['api.example.com']);
      });

      it('does not count an unchanged record as a changed item', async () => {
        const { logger, service } = arrange();
        dns.actions.set('api.example.com', 'unchanged');
        const lines = logger.successes;

        await service.provision(
          [withEnvironments(HOST, [envTarget('prod', HOST, { back: 'api.example.com', zone: 'example.com' })])],
          runOf({ dns, dnsProvider: 'ionos' }),
        );

        expect(lines.join('\n')).to.include('0 application item(s) changed');
      });

      it('reports a created record as a changed item', async () => {
        const { logger, service } = arrange();
        const lines = logger.successes;

        await service.provision(
          [withEnvironments(HOST, [envTarget('prod', HOST, { back: 'api.example.com', zone: 'example.com' })])],
          runOf({ dns, dnsProvider: 'ionos' }),
        );

        expect(lines.join('\n')).to.include('dns: created A record api.example.com');
      });

      it('case 2: a run with no DNS wiring reaches the applications with no DNS step', async () => {
        const { service } = arrange();

        // The run type carries no DNS port here. Were the service to reach for one it would throw,
        // so the provision resolving with its events ('apps' only) is the assertion.
        await service.provision(
          [withEnvironments(HOST, [envTarget('prod', HOST, { back: 'api.example.com', front: 'app.example.com' })])],
          runOf(),
        );

        expect(events.filter((event) => event.startsWith('dns') || event.startsWith('apps'))).to.deep.equal([
          'apps prod',
        ]);
      });
    });
  });

  describe('backups', () => {
    const HOST = '203.0.113.10';
    const SFTP: BackupDestination = {
      encryption: false,
      host: 'backups.example.com',
      hostKey: 'backups.example.com ssh-ed25519 AAAA',
      path: '/copies',
      port: 22,
      type: 'sftp',
      user: 'shop',
    };

    it('ensures the backups of an environment after its applications, only when it declares them', async () => {
      const { service } = arrange();

      await service.provision(
        [withEnvironments(HOST, [declaresBackups(envTarget('prod', HOST)), envTarget('dev', HOST)])],
        runOf(),
      );

      expect(events.filter((event) => event.startsWith('apps') || event.startsWith('backups'))).to.deep.equal([
        'apps prod',
        'backups prod',
        'apps dev',
      ]);
    });

    it('hands the resources the application layer returned to the backups', async () => {
      const { service } = arrange();
      applications.results.set('prod', {
        appliesAtNextDeployment: [],
        appliesOnlyByPush: [],
        changed: [],
        resources: { backendUuid: 'backend9', postgresUuid: 'pg9' },
        urls: { backend: 'b', frontend: 'f' },
      });

      await service.provision([withEnvironments(HOST, [declaresBackups(envTarget('prod', HOST))])], runOf());

      expect(fakeBackups.ensured).to.deep.equal([
        { environment: 'prod', resources: { backendUuid: 'backend9', postgresUuid: 'pg9' } },
      ]);
    });

    it('never touches the backups of a project that declares none', async () => {
      const { service } = arrange();

      await service.provision([withEnvironments(HOST, [envTarget('prod', HOST)])], runOf());

      expect(fakeBackups.ensured).to.deep.equal([]);
    });

    it('lists the backup items in the environment summary, under backup', async () => {
      const { logger, service } = arrange();
      fakeBackups.items.set('prod', [{ area: 'backup', description: 'wrote the backup settings of prod' }]);

      await service.provision([withEnvironments(HOST, [declaresBackups(envTarget('prod', HOST))])], runOf());

      expect(logger.successes.join('\n')).to.include('backup: wrote the backup settings of prod');
    });

    it('stops at a failing backup setup, naming the environment and the server', async () => {
      const { service } = arrange();
      fakeBackups.failures.set('prod', new Error('settings refused'));

      const message = await rejection(
        service.provision([withEnvironments(HOST, [declaresBackups(envTarget('prod', HOST))])], runOf()),
      );

      expect(message).to.include(HOST);
      expect(message).to.include('environment prod');
      expect(message).to.include('settings refused');
    });

    it('passes the declared destination to the platform, so an sftp host key reaches the playbook', async () => {
      const { platform, service } = arrange();

      await service.provision([withEnvironments(HOST, [])], runOf({ backupDestination: SFTP }));

      expect(platform.ensureOptions).to.deep.equal([{ backupDestination: SFTP, deployKeys: [], fullUpgrade: false }]);
    });

    it('passes no destination when none is declared', async () => {
      const { platform, service } = arrange();

      await service.provision([withEnvironments(HOST, [])], runOf());

      expect(platform.ensureOptions[0]).to.not.have.property('backupDestination');
    });

    it('passes the same declared destination to the audit of the platform', async () => {
      const { platform, service } = arrange();

      await service.audit([withEnvironments(HOST, [])], { backupDestination: SFTP });

      expect(platform.auditOptions).to.deep.equal([{ backupDestination: SFTP, deployKeys: [] }]);
    });

    it('prints the last successful copy of each environment that declares backups', async () => {
      const { logger, service } = arrange();
      fakeBackups.last.set('prod', { date: new Date('2026-10-17T03:01:12Z'), id: 'abcdefghjk' });

      const report = await service.audit(
        [withEnvironments(HOST, [declaresBackups(envTarget('prod', HOST)), envTarget('dev', HOST)])],
      );

      const output = logger.infos.join('\n');
      expect(output).to.include('prod');
      expect(output).to.include('2026-10-17T03:01:12.000Z');
      expect(output).to.include('abcdefghjk');
      expect(fakeBackups.lastRead).to.deep.equal(['prod']);
      expect(report.clean).to.equal(true);
    });

    it('says an environment has no successful copy yet, without changing the audit result', async () => {
      const { logger, service } = arrange();

      const report = await service.audit([withEnvironments(HOST, [declaresBackups(envTarget('prod', HOST))])]);

      expect(logger.infos.join('\n')).to.include('no successful copy yet');
      expect(report.clean).to.equal(true);
    });

    it('warns that the last copy is unknown when reading it fails, and the audit goes on with the same result', async () => {
      const { logger, service } = arrange();
      fakeBackups.lastFailures.set('prod', new Error('The backup command for prod failed on 203.0.113.10 (exit code 1).'));
      fakeBackups.last.set('qa', { date: new Date('2026-10-17T03:01:12Z'), id: 'abcdefghjk' });

      const report = await service.audit([
        withEnvironments(HOST, [declaresBackups(envTarget('prod', HOST)), declaresBackups(envTarget('qa', HOST))]),
      ]);

      expect(logger.warnings).to.include(
        `${HOST}/prod: last backup unknown: The backup command for prod failed on 203.0.113.10 (exit code 1).`,
      );
      expect(logger.infos.join('\n')).to.include('abcdefghjk');
      expect(fakeBackups.lastRead).to.deep.equal(['prod', 'qa']);
      expect(report.clean).to.equal(true);
    });

    it('keeps drift as drift when backups are reported', async () => {
      const { platform, service } = arrange();
      platform.auditResults.set(HOST, { drifted: [{ area: 'backup', description: 'Write the backup timers' }] });

      const report = await service.audit([withEnvironments(HOST, [declaresBackups(envTarget('prod', HOST))])]);

      expect(report.clean).to.equal(false);
    });

    it('reads nothing from the backups of a project that declares none', async () => {
      const { service } = arrange();

      await service.audit([withEnvironments(HOST, [envTarget('prod', HOST)])]);

      expect(fakeBackups.lastRead).to.deep.equal([]);
    });
  });

  describe('deploy keys', () => {
    const HOST = '203.0.113.10';

    it('reads the entries of the server before it ensures the platform', async () => {
      const { platform, service } = arrange();
      platform.serverKeys.set(HOST, [PROD_KEY]);

      await service.provision([target(HOST)], runOf());

      expect(events.slice(0, 2)).to.deep.equal(['read keys', 'ensure']);
    });

    it('keeps the entries it read when nothing chooses otherwise', async () => {
      const { platform, service } = arrange();
      platform.serverKeys.set(HOST, [PROD_KEY, DEV_KEY]);

      await service.provision([target(HOST)], runOf());

      expect(platform.ensureOptions[0]?.deployKeys).to.deep.equal([PROD_KEY, DEV_KEY]);
    });

    it('passes the chosen kept keys plus rotated candidates to ensurePlatform', async () => {
      const candidate: DeployKeyEntry = { ...DEV_KEY, publicKey: DEV_KEY.publicKey.replace('AAAAA', 'BBBBB') };
      const seen: DeployKeyEntry[][] = [];
      const { platform, service } = arrange();
      platform.serverKeys.set(HOST, [PROD_KEY, DEV_KEY]);

      await service.provision(
        [target(HOST)],
        runOf({
          chooseDeployKeys(_server, current) {
            seen.push(current);
            return [...current.filter((entry) => entry.identity === 'alpha.prod'), candidate];
          },
        }),
      );

      expect(seen).to.deep.equal([[PROD_KEY, DEV_KEY]]);
      expect(platform.ensureOptions[0]?.deployKeys).to.deep.equal([PROD_KEY, candidate]);
    });

    it('gives a server that holds no entries an empty list', async () => {
      const { platform, service } = arrange();

      await service.provision([target(HOST)], runOf());

      expect(platform.ensureOptions[0]?.deployKeys).to.deep.equal([]);
    });

    it('hands the audit the keys read from the server, never chosen ones', async () => {
      const { platform, service } = arrange();
      platform.serverKeys.set(HOST, [PROD_KEY]);

      await service.audit([target(HOST)]);

      expect(events.slice(0, 2)).to.deep.equal(['read keys', 'audit']);
      expect(platform.auditOptions[0]?.deployKeys).to.deep.equal([PROD_KEY]);
    });
  });

  describe('provision', () => {
    it('ensures the platform once per target, in order', async () => {
      const { platform, service } = arrange();

      await service.provision([target('203.0.113.10'), target('203.0.113.11')], runOf());

      expect(platform.ensured).to.deep.equal(['203.0.113.10', '203.0.113.11']);
    });

    it('does not ask for the full upgrade unless the run requests it', async () => {
      const { platform, service } = arrange();

      await service.provision([target('203.0.113.10')], runOf());
      await service.provision([target('203.0.113.10')], runOf({ fullUpgrade: true }));

      expect(platform.ensureOptions).to.deep.equal([
        { deployKeys: [], fullUpgrade: false },
        { deployKeys: [], fullUpgrade: true },
      ]);
    });

    it('never passes the full upgrade to the audit', async () => {
      const { platform, service } = arrange();

      await service.audit([target('203.0.113.10')]);

      expect(platform.ensureOptions).to.deep.equal([]);
      expect(platform.audited).to.deep.equal(['203.0.113.10']);
    });

    it('opens a fresh connection after the SSH configuration changed', async () => {
      const { platform, service, shell } = arrange();
      platform.ensureResults.set('203.0.113.10', {
        changed: [{ area: 'ssh', description: 'Write the SSH hardening drop-in' }],
      });

      await service.provision([target('203.0.113.10')], runOf());

      const checks = accessChecks(shell);
      expect(checks).to.have.length(1);
      expect(checks[0].target.host).to.equal('203.0.113.10');
    });

    it('does not re-check access when the SSH configuration did not change', async () => {
      const { platform, service, shell } = arrange();
      platform.ensureResults.set('203.0.113.10', {
        changed: [{ area: 'firewall', description: 'Allow routed HTTP' }],
      });

      await service.provision([target('203.0.113.10')], runOf());

      expect(accessChecks(shell)).to.deep.equal([]);
    });

    it('fails, naming the server, when access cannot be confirmed after an SSH change', async () => {
      const { platform, service, shell } = arrange();
      platform.ensureResults.set('203.0.113.10', {
        changed: [{ area: 'ssh', description: 'Write the SSH hardening drop-in' }],
      });
      shell.result = { exitCode: 255, stderr: 'Permission denied', stdout: '' };

      const message = await rejection(service.provision([target('203.0.113.10')], runOf()));

      expect(message).to.include('203.0.113.10');
    });

    it('prints the tunnel command of every server after all succeeded', async () => {
      const { logger, service } = arrange();

      await service.provision([target('203.0.113.10'), target('203.0.113.11')], runOf());

      const output = logger.infos.join('\n');
      expect(output).to.include('root@203.0.113.10');
      expect(output).to.include('root@203.0.113.11');
      expect(output).to.include('-L 8000:localhost:8000');
    });

    it('stops at the first failure, naming the server, and prints no tunnel', async () => {
      const { logger, platform, service } = arrange();
      platform.failures.set('203.0.113.11', new Error('the playbook failed'));

      const message = await rejection(
        service.provision(
          [target('203.0.113.10'), target('203.0.113.11'), target('203.0.113.12')],
          runOf(),
        ),
      );

      expect(message).to.include('203.0.113.11');
      expect(message).to.include('the playbook failed');
      expect(platform.ensured).to.deep.equal(['203.0.113.10', '203.0.113.11']);
      expect(logger.infos.join('\n')).to.not.include('ssh -N');
    });

    describe('admin email domain', () => {
      it('fails on a null MX before any remote call, naming the setting and the DNS requirement', async () => {
        const { platform, service, shell } = arrange({
          adminPasswordSet: true,
          dns: lookupOf({ a: ['93.184.216.34'], mx: [{ exchange: '', priority: 0 }] }),
        });

        const message = await rejection(
          service.provision([target('203.0.113.10', 'ops@example.com')], runOf()),
        );

        expect(message).to.include('deployment.coolify.admin.email');
        expect(message).to.include('DNS records');
        expect(platform.ensured).to.deep.equal([]);
        expect(shell.runs).to.deep.equal([]);
      });

      it('fails when the domain has no MX, A or AAAA record', async () => {
        const { platform, service } = arrange({
          adminPasswordSet: true,
          dns: lookupOf({}),
        });

        const message = await rejection(
          service.provision([target('203.0.113.10', 'ops@nowhere.invalid')], runOf()),
        );

        expect(message).to.include('deployment.coolify.admin.email');
        expect(message).to.include('nowhere.invalid');
        expect(platform.ensured).to.deep.equal([]);
      });

      it('accepts a domain with an MX record', async () => {
        const { platform, service } = arrange({ adminPasswordSet: true });

        await service.provision([target('203.0.113.10')], runOf());

        expect(platform.ensured).to.deep.equal(['203.0.113.10']);
      });

      it('accepts a domain that only has an A record', async () => {
        const { service } = arrange({
          adminPasswordSet: true,
          dns: lookupOf({ a: ['192.0.2.1'] }),
        });

        await service.provision([target('203.0.113.10')], runOf());
      });

      it('accepts a domain that only has an AAAA record', async () => {
        const { service } = arrange({
          adminPasswordSet: true,
          dns: lookupOf({ aaaa: ['2001:db8::1'] }),
        });

        await service.provision([target('203.0.113.10')], runOf());
      });

      it('does not look anything up when the admin password is not set', async () => {
        const dns = lookupOf({});
        const { platform, service } = arrange({ adminPasswordSet: false, dns });

        await service.provision([target('203.0.113.10', 'ops@example.com')], runOf());

        expect(dns.calls).to.equal(0);
        expect(platform.ensured).to.deep.equal(['203.0.113.10']);
      });
    });
  });

  describe('audit', () => {
    it('is clean when no item drifted and no port violates the expectation', async () => {
      const { platform, service } = arrange();

      const report = await service.audit([target('203.0.113.10')]);

      expect(report.clean).to.equal(true);
      expect(platform.audited).to.deep.equal(['203.0.113.10']);
    });

    it('probes the declared SSH port instead of 22', async () => {
      const { service } = arrange({ open: [2222] });

      const report = await service.audit([{ ...target('203.0.113.10'), port: 2222 }]);

      expect(report.clean).to.equal(true);
    });

    it('is not clean when the playbook reports drift', async () => {
      const { platform, service } = arrange();
      platform.auditResults.set('203.0.113.10', {
        drifted: [{ area: 'ssh', description: 'Write the SSH hardening drop-in' }],
      });

      const report = await service.audit([target('203.0.113.10')]);

      expect(report.clean).to.equal(false);
      expect(report.servers[0].drifted).to.have.length(1);
    });

    it('is not clean when a port violates the expectation, and names it', async () => {
      const { service } = arrange({ open: [22, 8000] });

      const report = await service.audit([target('203.0.113.10')]);

      expect(report.clean).to.equal(false);
      expect(report.servers[0].violations.join('\n')).to.include('8000');
    });

    it('reports the drift and the violations in the log', async () => {
      const { logger, platform, service } = arrange({ open: [22, 8000] });
      platform.auditResults.set('203.0.113.10', {
        drifted: [{ area: 'ssh', description: 'Write the SSH hardening drop-in' }],
      });

      await service.audit([target('203.0.113.10')]);

      const output = logger.warnings.join('\n');
      expect(output).to.include('Write the SSH hardening drop-in');
      expect(output).to.include('8000');
    });

    it('fails, naming the server, when the audit cannot run (for example no Ansible environment)', async () => {
      const { platform, service } = arrange();
      platform.failures.set('203.0.113.10', new Error('Run "catalyst provision" first.'));

      const message = await rejection(service.audit([target('203.0.113.10')]));

      expect(message).to.include('203.0.113.10');
      expect(message).to.include('catalyst provision');
    });

    it('does not check the admin email domain', async () => {
      const dns = lookupOf({});
      const { service } = arrange({ adminPasswordSet: true, dns });

      await service.audit([target('203.0.113.10', 'ops@example.com')]);

      expect(dns.calls).to.equal(0);
    });
  });
});
