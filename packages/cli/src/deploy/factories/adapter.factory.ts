import { readFileSync } from 'node:fs';
import { join } from 'node:path';

import type { BackupDestinationSecrets, BackupSecretsIo } from '../domain/backup-secrets.ts';
import type { DeployKeyPair } from '../domain/deploy-key.ts';
import type { ResolvedDeployment } from '../domain/deployment-resolver.ts';
import type { OauthSource } from '../domain/oauth-keys.ts';
import type { BackupPort } from '../ports/backup.port.ts';
import type { CiCdPort } from '../ports/cicd.port.ts';
import type { LoggerPort } from '../ports/logger.port.ts';
import type { RemoteShellPort } from '../ports/remote-shell.port.ts';
import type { DnsWiring, ProvisionPorts, ProvisionRun } from '../services/provision.service.ts';

import { CliLoggerAdapter } from '../adapters/cli-logger.adapter.ts';
import {
  CoolifyApplicationAdapter,
  type CoolifyApplicationSecrets,
} from '../adapters/coolify-application.adapter.ts';
import { CoolifyBackupAdapter } from '../adapters/coolify-backup.adapter.ts';
import {
  CoolifyPlatformAdapter,
  type CoolifyPlatformSecrets,
} from '../adapters/coolify-platform.adapter.ts';
import { GithubCiCdAdapter } from '../adapters/github-cicd.adapter.ts';
import { IonosDnsAdapter } from '../adapters/ionos-dns.adapter.ts';
import { OpenSshRemoteShellAdapter } from '../adapters/openssh-remote-shell.adapter.ts';
import { readDestinationSecrets } from '../domain/backup-secrets.ts';
import { POSTGRES_PORT } from '../domain/coolify-desired-state.ts';
import { deployIdentity } from '../domain/deploy-identity.ts';
import { chooseDeployKeys, generateDeployKey } from '../domain/deploy-key.ts';
import { readOauthSource } from '../domain/oauth-keys.ts';
import { readReportsRoleDeclaration, type ReportsRoleDeclaration } from '../domain/reports-role.ts';
import { cliOwnedKeys, parseRuntimeConfig } from '../domain/runtime-config.ts';
import { decryptToString, resolveAgeKeyFile } from '../domain/sops.ts';

/** The Coolify secrets come from the environment only, never from `aurora.yaml`. */
export function readCoolifySecrets(): CoolifyPlatformSecrets {
  return {
    adminPassword: process.env.CATALYST_COOLIFY_ADMIN_PASSWORD || undefined,
    sudoPassword: process.env.CATALYST_SUDO_PASSWORD || undefined,
  };
}

export function createCoolifyAdapters(
  secrets: CoolifyPlatformSecrets,
  createCicd: (logger: LoggerPort) => CiCdPort = createGithubCicd,
): ProvisionPorts {
  const logger = new CliLoggerAdapter();
  const remoteShell = new OpenSshRemoteShellAdapter();

  return {
    // The read side (the audit): it holds no destination secret.
    backups: new CoolifyBackupAdapter({ logger, remoteShell, secrets: { sudoPassword: secrets.sudoPassword } }),
    logger,
    platform: new CoolifyPlatformAdapter({ cicd: createCicd(logger), logger, remoteShell, secrets }),
    remoteShell,
  };
}

/** The adapter behind `catalyst backup list|run|restore`: no destination secret is ever read for it. */
export function createBackupAdapter(options: { logger: LoggerPort; remoteShell: RemoteShellPort }): BackupPort {
  return new CoolifyBackupAdapter({
    logger: options.logger,
    remoteShell: options.remoteShell,
    secrets: { sudoPassword: readCoolifySecrets().sudoPassword },
  });
}


/** Everything the application layer reads on the laptop. A `dnsProvider` of `ionos` always comes with its key, and exists only when a domain is declared. */
export type CoolifyAppSecrets = {
  /** One candidate pair per selected environment; only a rotated one is used. */
  deployKeys: Map<string, DeployKeyPair>;
  /** `CATALYST_GHCR_TOKEN`. */
  ghcrToken?: string;
  oauth: Map<string, OauthSource>;
  /** Only the environments that declare the reporting role variables (and a `back.database` to run it in). */
  reportsRole: Map<string, ReportsRoleDeclaration>;
  runtime: Map<string, Record<string, string>>;
} & ({ dnsProvider: 'ionos'; ionosApiKey: string } | { dnsProvider?: undefined });

/** The file system, sops and the environment, injectable so the local inputs can be tested. */
export interface CoolifyInputsIo {
  decrypt(file: string, keyFile: string): string;
  env: NodeJS.ProcessEnv;
  generateDeployKey(environment: string): DeployKeyPair;
  readOauth(dir: string, environment: string): OauthSource;
  resolveKeyFile(backDir: string): string;
}

export function defaultCoolifyInputsIo(): CoolifyInputsIo {
  return {
    decrypt: (file, keyFile) => decryptToString({ file, keyFile }),
    env: process.env,
    generateDeployKey,
    readOauth: readOauthSource,
    resolveKeyFile: (backDir) => resolveAgeKeyFile({ backDir }),
  };
}

/**
 * Reads every local input of the application layer before any remote action: the decrypted
 * runtime variables (rejecting keys the CLI owns), the OAuth keys, the registry token, one
 * deploy key candidate per environment, and `IONOS_API_KEY` only when a DNS provider and at least one domain are declared.
 */
export function readCoolifyAppSecrets(
  deployment: ResolvedDeployment,
  io: CoolifyInputsIo = defaultCoolifyInputsIo(),
): CoolifyAppSecrets {
  const runtime = new Map<string, Record<string, string>>();
  const reportsRole = new Map<string, ReportsRoleDeclaration>();
  const oauth = new Map<string, OauthSource>();
  const deployKeys = new Map<string, DeployKeyPair>();

  for (const server of deployment.servers) {
    for (const environment of server.environments) {
      const { back } = environment;
      const file = join(back.dir, back.dotEnvEnc);

      const variables = parseRuntimeConfig({
        content: io.decrypt(file, io.resolveKeyFile(back.dir)),
        file,
        owned: cliOwnedKeys({ database: Boolean(back.database), redis: back.redis }),
      });
      runtime.set(environment.name, variables);

      // An external database (no `back.database`) is the developer's: there is no resource to run SQL in.
      const declaration = back.database
        ? readReportsRoleDeclaration({
            decrypted: variables,
            file,
            main: { port: POSTGRES_PORT, schema: back.database.name },
            mainUser: back.database.user,
          })
        : undefined;
      if (declaration) {
        reportsRole.set(environment.name, declaration);
      }

      oauth.set(environment.name, io.readOauth(back.dir, environment.name));
      deployKeys.set(environment.name, io.generateDeployKey(deployIdentity(environment.project.name, environment.name)));
    }
  }

  const common = { deployKeys, ghcrToken: io.env.CATALYST_GHCR_TOKEN || undefined, oauth, reportsRole, runtime };

  // Case 1 only: a declared domain AND the provider. Without a domain no record is written.
  const declaresDomain = deployment.servers.some((server) =>
    server.environments.some((environment) => Boolean(environment.back.domain || environment.front.domain)),
  );
  if (deployment.dnsProvider !== 'ionos' || !declaresDomain) {
    return common;
  }

  const ionosApiKey = io.env.IONOS_API_KEY;
  if (!ionosApiKey) {
    throw new Error(
      'Missing environment variables: IONOS_API_KEY\nExport it in your shell before running provision.',
    );
  }

  return { ...common, dnsProvider: 'ionos', ionosApiKey };
}

export type BackupInputsIo = BackupSecretsIo;

export function defaultBackupInputsIo(): BackupInputsIo {
  return { env: process.env, readFile: (path) => readFileSync(path, 'utf8') };
}

/**
 * Reads the destination secrets of the backups before any remote action. It reads nothing, and
 * returns `undefined`, when no selected environment declares `backups`.
 */
export function readBackupSecrets(
  deployment: ResolvedDeployment,
  io: BackupInputsIo = defaultBackupInputsIo(),
): BackupDestinationSecrets | undefined {
  const declaresBackups = deployment.servers.some((server) =>
    server.environments.some((environment) => environment.backups !== undefined),
  );

  // `resolveDeployment` guarantees the destination whenever an environment declares backups.
  return declaresBackups ? readDestinationSecrets(deployment.backupDestination!, io) : undefined;
}

export function createGithubCicd(logger: LoggerPort): CiCdPort {
  return new GithubCiCdAdapter(logger);
}

/**
 * Builds the application layer of a `provision` run. Everything that can fail locally (GitHub
 * authentication, the repository's secret names and variables) is read here, before the service
 * makes its first remote call.
 */
export async function createCoolifyRun(options: {
  /** The destination secrets, read before any remote action; absent when no environment declares backups. */
  backupSecrets?: BackupDestinationSecrets;
  cicd: CiCdPort;
  deployment: ResolvedDeployment;
  fullUpgrade: boolean;
  logger: LoggerPort;
  platformSecrets: CoolifyPlatformSecrets;
  remoteShell: ProvisionPorts['remoteShell'];
  secrets: CoolifyAppSecrets;
}): Promise<ProvisionRun> {
  const { cicd, deployment, logger, secrets } = options;
  const { repo } = deployment.servers[0].environments[0].project;

  await cicd.verifyAuth();
  const github = {
    secrets: new Set(await cicd.listSecretNames({ repo })),
    variables: await cicd.listVariables({ repo }),
  };

  const applicationSecrets: CoolifyApplicationSecrets = {
    deployKeys: new Map(
      [...secrets.deployKeys].map(([name, pair]) => [
        name,
        { fingerprint: pair.fingerprint, privateKey: pair.privateKey },
      ]),
    ),
    ghcrToken: secrets.ghcrToken,
    oauth: secrets.oauth,
    reportsRole: secrets.reportsRole,
    runtime: secrets.runtime,
    sudoPassword: options.platformSecrets.sudoPassword,
  };
  const dnsWiring: DnsWiring =
    secrets.dnsProvider === 'ionos'
      ? { dns: new IonosDnsAdapter({ apiKey: secrets.ionosApiKey }, logger), dnsProvider: 'ionos' }
      : {};

  return {
    ...dnsWiring,
    applications: new CoolifyApplicationAdapter({
      cicd,
      logger,
      remoteShell: options.remoteShell,
      secrets: applicationSecrets,
    }),
    backupDestination: deployment.backupDestination,
    backups: new CoolifyBackupAdapter({
      destination: deployment.backupDestination,
      logger,
      remoteShell: options.remoteShell,
      secrets: { destination: options.backupSecrets, sudoPassword: options.platformSecrets.sudoPassword },
    }),
    chooseDeployKeys: (server, current) =>
      chooseDeployKeys({
        candidates: secrets.deployKeys,
        current,
        environments: server.environments.map((environment) => environment.name),
        github,
        project: deployment.servers[0].environments[0].project.name,
      }),
    fullUpgrade: options.fullUpgrade,
  };
}
