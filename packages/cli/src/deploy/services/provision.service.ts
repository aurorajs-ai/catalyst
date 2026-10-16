import type { DnsLookup } from '../domain/admin-email-domain.js';
import type { DeployKeyEntry } from '../domain/deploy-key.js';
import type { CoolifyServerTarget } from '../domain/deployment-resolver.js';
import type { TcpProbe } from '../domain/port-probe.js';
import type { LoggerPort } from '../ports/logger.port.js';
import type { EnsureOptions, PlatformItem, PlatformPort } from '../ports/platform.port.js';
import type { RemoteShellPort } from '../ports/remote-shell.port.js';

import { assertAdminEmailDomain } from '../domain/admin-email-domain.js';
import { buildTunnelCommand, probePorts, tcpProbe } from '../domain/port-probe.js';
import { SSH_AREA } from '../ports/platform.port.js';

const ACCESS_CHECK_TIMEOUT_MS = 30_000;

export interface ProvisionPorts {
  logger: LoggerPort;
  platform: PlatformPort;
  remoteShell: RemoteShellPort;
}

export interface ProvisionServiceOptions {
  /** True when `CATALYST_COOLIFY_ADMIN_PASSWORD` is set: the admin email domain is then checked. */
  adminPasswordSet: boolean;
  /**
   * Picks the deploy keys a server must hold after `provision`, given the entries it holds now:
   * the kept ones plus the rotated candidates. Without it every current entry is kept.
   */
  chooseDeployKeys?: (
    server: CoolifyServerTarget,
    current: DeployKeyEntry[],
  ) => DeployKeyEntry[];
  /** Defaults to `node:dns/promises`. */
  dnsLookup?: DnsLookup;
  /** Defaults to a `node:net` connection. */
  tcpProbe?: TcpProbe;
}

export interface ServerAudit {
  drifted: PlatformItem[];
  host: string;
  violations: string[];
}

export interface AuditReport {
  /** True only when no server has drift and no port violates the expectation. */
  clean: boolean;
  servers: ServerAudit[];
}

/** Orchestrates `provision` and `provision audit` for the Coolify provider over the ports only. */
export class ProvisionService {
  constructor(
    private readonly ports: ProvisionPorts,
    private readonly options: ProvisionServiceOptions,
  ) {}

  async audit(targets: CoolifyServerTarget[]): Promise<AuditReport> {
    const { logger, platform } = this.ports;
    const servers: ServerAudit[] = [];

    for (const server of targets) {
      logger.header(`Audit ${server.host}`);

      // eslint-disable-next-line no-await-in-loop
      const audit = await this.inServer(server, async () =>
        platform.auditPlatform(server, { deployKeys: await platform.readDeployKeys(server) }),
      );
      // eslint-disable-next-line no-await-in-loop
      const violations = await probePorts(server.host, server.port, this.options.tcpProbe ?? tcpProbe);

      for (const item of audit.drifted) {
        logger.warn(`${server.host}: drift in ${item.area}: ${item.description}`);
      }

      for (const violation of violations) {
        logger.warn(violation);
      }

      servers.push({ drifted: audit.drifted, host: server.host, violations });
    }

    return {
      clean: servers.every(
        (server) => server.drifted.length === 0 && server.violations.length === 0,
      ),
      servers,
    };
  }

  async provision(
    targets: CoolifyServerTarget[],
    options?: EnsureOptions,
  ): Promise<void> {
    const { logger, platform } = this.ports;
    const ensureOptions = options ?? { fullUpgrade: false };

    if (this.options.adminPasswordSet) {
      await this.checkAdminEmails(targets);
    }

    for (const server of targets) {
      logger.header(`Provision ${server.host}`);

      // eslint-disable-next-line no-await-in-loop
      const result = await this.inServer(server, async () => {
        const current = await platform.readDeployKeys(server);
        const deployKeys = this.options.chooseDeployKeys?.(server, current) ?? current;

        return platform.ensurePlatform(server, { ...ensureOptions, deployKeys });
      });
      logger.success(
        `${server.host}: ${result.changed.length} item(s) changed${result.changed.map((item) => `\n  - ${item.area}: ${item.description}`).join('')}`,
      );

      if (result.changed.some((item) => item.area === SSH_AREA)) {
        // eslint-disable-next-line no-await-in-loop
        await this.inServer(server, () => this.confirmAccess(server));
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
}
