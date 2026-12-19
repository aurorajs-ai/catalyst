import type { DnsLookup } from '../domain/admin-email-domain.ts';
import type { BackupDestination } from '../domain/backup-declaration.ts';
import type { DeployKeyEntry } from '../domain/deploy-key.ts';
import type {
  CoolifyEnvironmentTarget,
  CoolifyServerTarget,
} from '../domain/deployment-resolver.ts';
import type { TcpProbe } from '../domain/port-probe.ts';
import type { ApplicationPort } from '../ports/application.port.ts';
import type { BackupPort } from '../ports/backup.port.ts';
import type { DnsPort } from '../ports/dns.port.ts';
import type { LoggerPort } from '../ports/logger.port.ts';
import type { PlatformItem, PlatformPort } from '../ports/platform.port.ts';
import type { RemoteShellPort } from '../ports/remote-shell.port.ts';

import { assertAdminEmailDomain } from '../domain/admin-email-domain.ts';
import { applicationName, type ApplicationRole } from '../domain/coolify-desired-state.ts';
import { buildTunnelCommand, probePorts, tcpProbe } from '../domain/port-probe.ts';
import { SSH_AREA } from '../ports/platform.port.ts';

const ACCESS_CHECK_TIMEOUT_MS = 30_000;

export interface ProvisionPorts {
  /** The read side the audit uses: no destination secret. */
  backups: BackupPort;
  logger: LoggerPort;
  platform: PlatformPort;
  remoteShell: RemoteShellPort;
}

export interface ProvisionServiceOptions {
  /** True when `CATALYST_COOLIFY_ADMIN_PASSWORD` is set: the admin email domain is then checked. */
  adminPasswordSet: boolean;
  /** Defaults to `node:dns/promises`. */
  dnsLookup?: DnsLookup;
  /** Defaults to a `node:net` connection. */
  tcpProbe?: TcpProbe;
}

/**
 * DNS is wired only for a declared provider: a `dns` port exists exactly when `dnsProvider` is
 * `ionos`, so a target with a zone and no port is a type error, not a silent skip.
 */
export type DnsWiring = { dns: DnsPort; dnsProvider: 'ionos' } | { dns?: undefined; dnsProvider?: undefined };

/** What one `provision` run needs beyond the server layer: the application layer and its inputs. */
export type ProvisionRun = DnsWiring & {
  applications: ApplicationPort;
  /** The declared destination (public values), for the sftp host key the playbook writes. */
  backupDestination?: BackupDestination;
  /** Sets up the backups of an environment that declares them; built with the destination secrets. */
  backups: BackupPort;
  /**
   * Picks the deploy keys a server must hold after the run, given the entries it holds now: the
   * kept ones plus the rotated candidates. Required: nothing is kept by default.
   */
  chooseDeployKeys: (server: CoolifyServerTarget, current: DeployKeyEntry[]) => DeployKeyEntry[];
  /** Run the full `apt upgrade: dist` besides the security updates. */
  fullUpgrade: boolean;
};

export interface ServerAudit {
  drifted: PlatformItem[];
  host: string;
  violations: string[];
}

export interface AuditRun {
  /** The declaration `provision` passed to the platform, so the audit judges the same timers and files. */
  backupDestination?: BackupDestination;
}

export interface AuditReport {
  /** True only when no server has drift and no port violates the expectation. */
  clean: boolean;
  servers: ServerAudit[];
}

/** Orchestrates `provision` and `provision audit` for the Coolify provider over the ports only. */
export class ProvisionService {
  private readonly ports: ProvisionPorts;
  private readonly options: ProvisionServiceOptions;

  constructor(
    ports: ProvisionPorts,
    options: ProvisionServiceOptions,
  ) {
    this.ports = ports;
    this.options = options;
  }

  async audit(targets: CoolifyServerTarget[], run: AuditRun = {}): Promise<AuditReport> {
    const { logger, platform } = this.ports;
    const servers: ServerAudit[] = [];

    for (const server of targets) {
      logger.header(`Audit ${server.host}`);

      // eslint-disable-next-line no-await-in-loop
      const audit = await this.inServer(server, async () =>
        platform.auditPlatform(server, {
          ...(run.backupDestination && { backupDestination: run.backupDestination }),
          deployKeys: await platform.readDeployKeys(server),
        }),
      );
      // eslint-disable-next-line no-await-in-loop
      const violations = await probePorts(server.host, server.port, this.options.tcpProbe ?? tcpProbe);

      for (const item of audit.drifted) {
        logger.warn(`${server.host}: drift in ${item.area}: ${item.description}`);
      }

      for (const violation of violations) {
        logger.warn(violation);
      }

      // eslint-disable-next-line no-await-in-loop
      await this.reportLastBackups(server);

      servers.push({ drifted: audit.drifted, host: server.host, violations });
    }

    return {
      clean: servers.every(
        (server) => server.drifted.length === 0 && server.violations.length === 0,
      ),
      servers,
    };
  }

  async provision(targets: CoolifyServerTarget[], run: ProvisionRun): Promise<void> {
    const { logger, platform } = this.ports;

    if (this.options.adminPasswordSet) {
      await this.checkAdminEmails(targets);
    }

    const pending: Array<{ applications: string[]; environment: string; onlyByPush: string[] }> = [];

    for (const server of targets) {
      logger.header(`Provision ${server.host}`);

      // eslint-disable-next-line no-await-in-loop
      const result = await this.inServer(server, async () => {
        const current = await platform.readDeployKeys(server);
        const deployKeys = run.chooseDeployKeys(server, current);

        return platform.ensurePlatform(server, {
          ...(run.backupDestination && { backupDestination: run.backupDestination }),
          deployKeys,
          fullUpgrade: run.fullUpgrade,
        });
      });
      logger.success(
        `${server.host}: ${result.changed.length} item(s) changed${result.changed.map((item) => `\n  - ${item.area}: ${item.description}`).join('')}`,
      );

      if (result.changed.some((item) => item.area === SSH_AREA)) {
        // eslint-disable-next-line no-await-in-loop
        await this.inServer(server, () => this.confirmAccess(server));
      }

      for (const environment of server.environments) {
        // eslint-disable-next-line no-await-in-loop
        const applying = await this.inEnvironment(server, environment, () =>
          this.provisionEnvironment(server, environment, run),
        );
        if (applying.roles.length > 0) {
          pending.push({
            applications: applying.roles.map((role) => applicationName(environment.name, role)),
            environment: environment.name,
            onlyByPush: applying.onlyByPush.map((role) => applicationName(environment.name, role)),
          });
        }
      }
    }

    // `provision` deploys nothing: the change waits for the next deployment of each application.
    for (const { applications, environment, onlyByPush } of pending) {
      const general = applications.filter((application) => !onlyByPush.includes(application));
      if (general.length > 0) {
        logger.info(
          `Configuration changed on ${general.join(' and ')}: it applies at that application's next deployment, ` +
            `a push to environments/${environment} that changes its folder (backend/ or frontend/), ` +
            'or a redeploy from the Coolify dashboard.',
        );
      }

      for (const application of onlyByPush) {
        // The value is baked into the image at build time: a dashboard redeploy reuses the old image.
        logger.info(
          `Configuration changed on ${application}: its env_configuration is built into the image, so only a push to ` +
            `environments/${environment} that changes frontend/ applies it, not a dashboard redeploy.`,
        );
      }
    }

    for (const server of targets) {
      logger.info(
        `Coolify dashboard of ${server.host}, through an SSH tunnel:\n  ${buildTunnelCommand(server)}\nThen open http://localhost:8000`,
      );
    }
  }

  private async checkAdminEmails(targets: CoolifyServerTarget[]): Promise<void> {
    const emails = new Set(targets.map((server) => server.admin.email));

    for (const email of emails) {
      // eslint-disable-next-line no-await-in-loop
      await assertAdminEmailDomain(email, this.options.dnsLookup);
    }
  }

  /** The SSH change was applied; a fresh key login proves the developer is not locked out. */
  private async confirmAccess(server: CoolifyServerTarget): Promise<void> {
    const result = await this.ports.remoteShell.run({
      argv: ['true'],
      target: server,
      timeoutMs: ACCESS_CHECK_TIMEOUT_MS,
    });

    if (result.exitCode !== 0) {
      throw new Error(
        `A fresh key login to ${server.host} failed after the SSH configuration changed (exit ${result.exitCode}). Use the provider console to recover access.`,
      );
    }
  }

  /** A failing environment stops the run, naming the environment and its server. */
  private async inEnvironment<T>(
    server: CoolifyServerTarget,
    environment: CoolifyEnvironmentTarget,
    action: () => Promise<T>,
  ): Promise<T> {
    try {
      return await action();
    } catch (error) {
      throw new Error(`${server.host}: environment ${environment.name} failed: ${(error as Error).message}`);
    }
  }

  /** Names the server in any failure, so a multi-server run says where it stopped. */
  private async inServer<T>(
    server: CoolifyServerTarget,
    action: () => Promise<T>,
  ): Promise<T> {
    try {
      return await action();
    } catch (error) {
      const {message} = (error as Error);
      throw new Error(
        message.includes(server.host) ? message : `${server.host}: ${message}`,
      );
    }
  }

  /** Returns the applications, already deployed, whose configuration changed. */
  private async provisionEnvironment(
    server: CoolifyServerTarget,
    environment: CoolifyEnvironmentTarget,
    run: ProvisionRun,
  ): Promise<{ onlyByPush: ApplicationRole[]; roles: ApplicationRole[] }> {
    const { logger } = this.ports;
    const changed: PlatformItem[] = [];

    // The record must exist before Traefik asks Let's Encrypt for the certificate.
    if (run.dnsProvider === 'ionos') {
      for (const side of [environment.back, environment.front]) {
        if (side.domain) {
          // eslint-disable-next-line no-await-in-loop
          const record = await run.dns.upsertRecord({
            domain: side.domain,
            type: 'A',
            value: server.host,
            zone: side.dnsZone as string,
          });
          if (record.action !== 'unchanged') {
            changed.push({ area: 'dns', description: `${record.action} A record ${record.domain} -> ${server.host}` });
          }
        }
      }
    }

    const result = await run.applications.ensureApplications(environment);
    changed.push(...result.changed);

    if (environment.backups) {
      changed.push(...(await run.backups.ensureBackups(environment, result.resources)));
    }

    logger.success(
      `${server.host}/${environment.name}: ${changed.length} application item(s) changed${changed.map((item) => `\n  - ${item.area}: ${item.description}`).join('')}`,
    );
    logger.info(
      `${environment.name} backend: ${result.urls.backend}\n${environment.name} frontend: ${result.urls.frontend}`,
    );

    return { onlyByPush: result.appliesOnlyByPush, roles: result.appliesAtNextDeployment };
  }

  /**
   * Informs, never judges: a missing copy is not drift, and a copy that cannot be read is a warning,
   * so neither changes the audit result nor stops the audit of the other environments.
   */
  private async reportLastBackups(server: CoolifyServerTarget): Promise<void> {
    for (const environment of server.environments) {
      if (!environment.backups) {
        continue;
      }

      const label = `${server.host}/${environment.name}`;

      try {
        // eslint-disable-next-line no-await-in-loop
        const last = await this.ports.backups.lastSuccess(environment);
        this.ports.logger.info(
          last
            ? `${label}: last successful backup ${last.date.toISOString()} (${last.id})`
            : `${label}: no successful copy yet`,
        );
      } catch (error) {
        this.ports.logger.warn(`${label}: last backup unknown: ${(error as Error).message}`);
      }
    }
  }
}
