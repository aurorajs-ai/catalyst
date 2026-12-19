/* eslint-disable no-await-in-loop -- the API calls are sequential on purpose: each one depends on the previous */
import { randomBytes } from 'node:crypto';

import type { CoolifyEnvironmentTarget } from '../domain/deployment-resolver.ts';
import type { Privilege } from '../domain/privilege.ts';
import type { MissingOauthKeys, OauthKeys, OauthSource } from '../domain/oauth-keys.ts';
import type { ApplicationPort, ApplicationResources, ApplicationResult } from '../ports/application.port.ts';
import type { CiCdPort } from '../ports/cicd.port.ts';
import type { LoggerPort } from '../ports/logger.port.ts';
import type { PlatformItem } from '../ports/platform.port.ts';
import type { RemoteRunResult, RemoteShellPort, RemoteTarget } from '../ports/remote-shell.port.ts';

import {
  applicationBody,
  applicationName,
  type ApplicationRole,
  databaseResourceNames,
  desiredVariables,
  environmentBody,
  postgresBody,
  type PostgresIdentity,
  projectBody,
  readPostgres,
  readRedisPassword,
  redisBody,
  storageBody,
  UPLOAD_VOLUMES,
} from '../domain/coolify-desired-state.ts';
import { diffApplication, diffVariables, type EnvRow } from '../domain/coolify-diff.ts';
import {
  type AppUuids,
  buildAppsFileRead,
  buildAppsFileWrite,
  buildDeployTokenCommand,
  buildDeployTokenCountCommand,
  buildTokenFileCheck,
  parseDeployTokenCount,
  readDeployTokenResult,
} from '../domain/coolify-token.ts';
import { buildCurlArgv, buildCurlConfig, type CurlMethod, parseCurlResponse } from '../domain/curl-config.ts';
import { deployIdentity } from '../domain/deploy-identity.ts';
import {
  fingerprintOfPublicKeyLine,
  githubEnvPrefix,
  parseDeployKeyEntries,
  planDeployKey,
} from '../domain/deploy-key.ts';
import { buildKnownHosts } from '../domain/known-hosts.ts';
import { buildReadFileCommand, DEPLOY_AUTHORIZED_KEYS_FILE, FILE_MISSING_EXIT } from '../domain/remote-files.ts';
import {
  buildApplyScript,
  buildReadStateScript,
  buildReportsRoleArgv,
  buildScramVerifier,
  isDatabaseStarting,
  parseApplyResult,
  parseRoleState,
  passwordMatches,
  type ReportsRoleDeclaration,
} from '../domain/reports-role.ts';
import { closeSession, detectPrivilege, openSession } from './coolify-session.ts';

const PROBE_TIMEOUT_MS = 60_000;
const API_TIMEOUT_MS = 90_000;
const LOGIN_TIMEOUT_MS = 120_000;
const STDERR_LIMIT = 300;
const DOCKER_CONFIG = '/root/.docker/config.json';
const REGISTRY = 'ghcr.io';
/** A database created a moment ago may still be starting: the role step waits up to ~2 minutes. */
const ROLE_ATTEMPTS = 24;
const ROLE_RETRY_DELAY_MS = 5000;

export interface CoolifyApplicationSecrets {
  /** The key pair candidate per environment: only a rotated environment uses it. */
  deployKeys: Map<string, { fingerprint: string; privateKey: string }>;
  /** `CATALYST_GHCR_TOKEN`: a classic token with `read:packages`. */
  ghcrToken?: string;
  /** The OAuth key pair per environment (read from files named after it), or the marker that it is missing locally. */
  oauth: Map<string, OauthSource>;
  /** The read-only reporting role per environment that declares `REPORTS_DATABASE_USER` and `REPORTS_DATABASE_PASSWORD`. */
  reportsRole?: Map<string, ReportsRoleDeclaration>;
  /** The decrypted runtime variables per environment, already checked for CLI-owned keys. */
  runtime: Map<string, Record<string, string>>;
  sudoPassword?: string;
}

export interface CoolifyApplicationAdapterOptions {
  cicd: CiCdPort;
  logger: LoggerPort;
  /** Defaults to 24 random bytes, base64url. */
  randomPassword?: () => string;
  remoteShell: RemoteShellPort;
  secrets: CoolifyApplicationSecrets;
  /** Waits between attempts to reach a database that is still starting; defaults to a timer. */
  sleep?: (ms: number) => Promise<void>;
}

interface Named {
  name: string;
  uuid: string;
}

interface EnvironmentContents {
  applications: Named[];
  postgresqls: Named[];
  redis: Named[];
}

/** What one `ensureApplications` call carries from step to step. */
interface Run {
  environment: CoolifyEnvironmentTarget;
  items: PlatformItem[];
  privilege: Privilege;
  remote: RemoteTarget;
  token: string;
}

/** The line of psql's stderr that carries the error (`ERROR:`, `FATAL:` or `psql: error:`), else the first non-empty one, truncated. */
function firstError(stderr: string): string {
  const lines = stderr.split('\n').filter((line) => line.trim() !== '');
  const carrier = lines.find((line) => /ERROR:|FATAL:|psql: error:/.test(line)) ?? lines[0] ?? '';

  return carrier.trim().slice(0, STDERR_LIMIT);
}

function tail(text: string): string {
  return text.trim().slice(-STDERR_LIMIT);
}

/**
 * Creates and aligns the application layer of one Coolify environment over the
 * API on the server (curl through `RemoteShellPort`, request on stdin).
 *
 * Secrets: the runtime variables, OAuth keys, registry token and deploy key
 * candidates arrive through the constructor. The per-run Coolify token and
 * every secret travel only on stdin, and nothing secret reaches a result, a
 * log line or an error message: API errors carry the status, never the body.
 */
export class CoolifyApplicationAdapter implements ApplicationPort {
  private readonly cicd: CiCdPort;
  private readonly logger: LoggerPort;
  private readonly randomPassword: () => string;
  private readonly remoteShell: RemoteShellPort;
  private readonly secrets: CoolifyApplicationSecrets;
  private readonly sleep: (ms: number) => Promise<void>;

  constructor(options: CoolifyApplicationAdapterOptions) {
    this.cicd = options.cicd;
    this.logger = options.logger;
    this.randomPassword = options.randomPassword ?? (() => randomBytes(24).toString('base64url'));
    this.remoteShell = options.remoteShell;
    this.secrets = options.secrets;
    this.sleep = options.sleep ?? (async (ms) => new Promise((resolve) => { setTimeout(resolve, ms); }));
  }

  async ensureApplications(target: CoolifyEnvironmentTarget): Promise<ApplicationResult> {
    const remote = target.server;
    const privilege = await detectPrivilege(this.remoteShell, remote, this.secrets.sudoPassword);
    const spinner = this.logger.step(`Configuring the applications of ${target.name} on ${remote.host}`);
    const token = await openSession(this.remoteShell, remote, privilege, ['root']);
    const run: Run = { environment: target, items: [], privilege, remote, token: token.token };
    let failure: unknown;
    let appliesAtNextDeployment: ApplicationRole[] = [];
    let appliesOnlyByPush: ApplicationRole[] = [];
    let urls = { backend: '', frontend: '' };
    let addressed: ApplicationResources = { backendUuid: '' };

    try {
      await this.ensureRegistryCredential(run);
      const resources = await this.ensureResources(run);
      appliesAtNextDeployment = resources.appliesAtNextDeployment;
      urls = resources.urls;
      addressed = resources.addressed;
      await this.ensureDeployTrigger(run, resources.applications);
      const frontEnvConfigurationChanged = await this.ensureGithub(run);
      // Baked into the image at build time: a deployed frontend only gets it from a new build.
      if (frontEnvConfigurationChanged && (await this.hasFinishedDeployment(run, resources.applications.frontend))) {
        appliesOnlyByPush = ['frontend'];
        if (!appliesAtNextDeployment.includes('frontend')) {
          appliesAtNextDeployment = [...appliesAtNextDeployment, 'frontend'];
        }
      }
    } catch (error) {
      failure = error;
    }

    try {
      await closeSession(this.remoteShell, remote, privilege, token.id);
    } catch (error) {
      if (failure === undefined) {
        failure = error;
      } else {
        this.logger.warn(`The session token on ${remote.host} could not be revoked: ${(error as Error).message}`);
      }
    }

    if (failure !== undefined) {
      spinner.fail(`The applications of ${target.name} on ${remote.host} failed`);
      throw failure;
    }

    spinner.succeed(`The applications of ${target.name} on ${remote.host} are ready`);

    return { appliesAtNextDeployment, appliesOnlyByPush, changed: run.items, resources: addressed, urls };
  }

  private async api(run: Run, method: CurlMethod, path: string, body?: unknown): Promise<unknown> {
    const result = await this.remoteShell.run({
      argv: buildCurlArgv(path),
      stdin: buildCurlConfig({ body, method, token: run.token }),
      target: run.remote,
      timeoutMs: API_TIMEOUT_MS,
    });

    if (result.exitCode !== 0) {
      throw new Error(
        `Coolify API ${method} ${path} failed on ${run.remote.host} (curl exit ${result.exitCode}): ${tail(result.stderr)}`,
      );
    }

    const response = parseCurlResponse(result.stdout);
    if (response.status < 200 || response.status >= 300) {
      throw new Error(`Coolify API ${method} ${path} answered HTTP ${response.status}.`);
    }

    return response.body ? JSON.parse(response.body) : undefined;
  }

  private assertSuccess(result: RemoteRunResult, what: string, remote: RemoteTarget): void {
    if (result.exitCode !== 0) {
      throw new Error(`${what} failed on ${remote.host} (exit ${result.exitCode}): ${tail(result.stderr)}`);
    }
  }

  private async ensureApplication(
    run: Run,
    role: ApplicationRole,
    ids: { projectUuid: string; serverUuid: string },
    existing: Named | undefined,
  ): Promise<{ created: boolean; patched: boolean; url: string; uuid: string }> {
    const desired = applicationBody(role, run.environment, ids);
    const name = applicationName(run.environment.name, role);
    const declared = (role === 'backend' ? run.environment.back : run.environment.front).domain;

    if (existing === undefined) {
      const created = (await this.api(run, 'POST', 'applications/dockerimage', desired)) as { uuid: string };
      run.items.push({ area: 'application', description: `created application ${name}` });
      // Without a declared domain the URL is the generated one: `http://<uuid>.<ip>.sslip.io`.
      const url = declared
        ? `https://${declared}`
        : await this.readFqdn(run, created.uuid, name);

      return { created: true, patched: false, url, uuid: created.uuid };
    }

    const actual = (await this.api(run, 'GET', `applications/${existing.uuid}`)) as Record<string, unknown>;
    const diff = diffApplication(desired, actual);

    if (diff.fields.length > 0) {
      await this.api(run, 'PATCH', `applications/${existing.uuid}`, diff.patch);
      run.items.push({
        area: 'application',
        description: `updated application ${name}: ${diff.fields.join(', ')}`,
      });
    }

    return {
      created: false,
      patched: diff.fields.length > 0,
      url: declared ? `https://${declared}` : requireFqdn(actual.fqdn, name),
      uuid: existing.uuid,
    };
  }

  private async ensureDatabases(
    run: Run,
    ids: { projectUuid: string; serverUuid: string },
    contents: EnvironmentContents,
  ): Promise<{ postgres?: PostgresIdentity & { uuid: string }; redis?: { password: string; uuid: string } }> {
    const { environment } = run;
    const names = databaseResourceNames(environment.name);
    const result: Awaited<ReturnType<CoolifyApplicationAdapter['ensureDatabases']>> = {};

    if (environment.back.database) {
      let uuid = contents.postgresqls.find((resource) => resource.name === names.postgres)?.uuid;
      if (uuid === undefined) {
        const created = (await this.api(
          run,
          'POST',
          'databases/postgresql',
          postgresBody(environment, ids, this.randomPassword()),
        )) as { uuid: string };
        uuid = created.uuid;
        run.items.push({ area: 'database', description: `created database ${names.postgres}` });
      }

      const resource = (await this.api(run, 'GET', `databases/${uuid}`)) as Parameters<typeof readPostgres>[0];
      const identity = readPostgres(resource);
      const declared = environment.back.database;
      if (identity.database !== declared.name || identity.user !== declared.user) {
        throw new Error(
          `The PostgreSQL resource ${names.postgres} of environment ${environment.name} has database "${identity.database}" and user "${identity.user}", but aurora.yaml declares database "${declared.name}" and user "${declared.user}". Coolify creates the database once and the CLI never changes it: declare the existing values, or delete the database ${names.postgres} in the Coolify dashboard (its data is lost), then run "catalyst provision" again.`,
        );
      }

      result.postgres = { ...identity, uuid };

      const reportsRole = this.secrets.reportsRole?.get(environment.name);
      if (reportsRole) {
        await this.ensureReportsRole(run, result.postgres, reportsRole);
      }
    }

    if (environment.back.redis) {
      let uuid = contents.redis.find((resource) => resource.name === names.redis)?.uuid;
      if (uuid === undefined) {
        const created = (await this.api(
          run,
          'POST',
          'databases/redis',
          redisBody(environment, ids, this.randomPassword()),
        )) as { uuid: string };
        uuid = created.uuid;
        run.items.push({ area: 'database', description: `created database ${names.redis}` });
      }

      const resource = (await this.api(run, 'GET', `databases/${uuid}`)) as { internal_db_url?: string };
      result.redis = { password: readRedisPassword(resource), uuid };
    }

    return result;
  }

  private async ensureDeployTrigger(run: Run, uuids: AppUuids): Promise<void> {
    const { environment } = run;
    const identity = deployIdentity(environment.project.name, environment.name);

    const wanted = buildAppsFileWrite(identity, uuids);
    const current = await this.readFile(run, buildAppsFileRead(identity));
    if (current !== wanted.stdin) {
      await this.privileged(run, wanted.argv, wanted.stdin, 'Writing the deploy apps file');
      run.items.push({ area: 'trigger', description: `wrote the application uuids of ${environment.name}` });
    }

    const count = parseDeployTokenCount(
      (await this.privileged(run, buildDeployTokenCountCommand(identity))).stdout,
    );
    const fileCheck = await this.privileged(run, buildTokenFileCheck(identity));
    if (count === 0 || fileCheck.exitCode !== 0) {
      const issued = await this.privileged(run, buildDeployTokenCommand(identity));
      if (issued.exitCode !== 0 || !readDeployTokenResult(issued.stdout)) {
        throw new Error(`The deploy token of ${environment.name} could not be stored on ${run.remote.host}.`);
      }

      run.items.push({ area: 'trigger', description: `issued the deploy token of ${environment.name}` });
    }
  }

  /** Returns whether `<ENV>_FRONT_ENV_CONFIGURATION` was rewritten (a different value than GitHub held). */
  private async ensureGithub(run: Run): Promise<boolean> {
    const { environment, remote } = run;
    const identity = deployIdentity(environment.project.name, environment.name);
    const { repo } = environment.project;
    const prefix = githubEnvPrefix(environment.name);
    const keyName = `${prefix}_DEPLOY_SSH_KEY`;
    const fingerprintName = `${prefix}_DEPLOY_SSH_KEY_FINGERPRINT`;
    const runnerVariable = `${prefix}_DEPLOY_RUNNER`;
    const runnerName = `${environment.project.name}-${environment.name}`;

    const entries = parseDeployKeyEntries((await this.readFile(run, buildReadFileCommand(DEPLOY_AUTHORIZED_KEYS_FILE))) ?? '');
    const entry = entries.find((candidate) => candidate.identity === identity);
    if (entry === undefined) {
      throw new Error(`${remote.host} holds no deploy key for ${identity}.`);
    }

    const serverFingerprint = fingerprintOfPublicKeyLine(entry.publicKey);
    const [secretNames, variables] = await Promise.all([
      this.cicd.listSecretNames({ repo }),
      this.cicd.listVariables({ repo }),
    ]);

    const hostKeys = await this.remoteShell.run({
      argv: ['sh', '-c', 'cat /etc/ssh/ssh_host_*_key.pub'],
      target: remote,
      timeoutMs: PROBE_TIMEOUT_MS,
    });
    this.assertSuccess(hostKeys, 'Reading the SSH host keys', remote);

    const desired: Record<string, string> = {
      [`${prefix}_DEPLOY_SSH_HOST`]: remote.host,
      [`${prefix}_DEPLOY_SSH_KNOWN_HOSTS`]: buildKnownHosts({
        host: remote.host,
        hostKeys: [hostKeys.stdout],
        port: remote.port,
      }),
      [`${prefix}_DEPLOY_SSH_PORT`]: String(remote.port),
      [`${prefix}_FRONT_ENV_CONFIGURATION`]: environment.front.envConfiguration,
      // The server layer ran first, so the variable never points at a runner that was not registered.
      ...(environment.runner && { [runnerVariable]: JSON.stringify(['self-hosted', runnerName]) }),
    };
    const differing = Object.fromEntries(Object.entries(desired).filter(([name, value]) => variables[name] !== value));

    if (Object.keys(differing).length > 0) {
      await this.cicd.setVariables({ repo, variables: differing });
      for (const name of Object.keys(differing)) {
        run.items.push({ area: 'github', description: `set variable ${name}` });
      }
    }

    if (!environment.runner) {
      await this.removeRunner(run, { name: runnerName, variable: runnerVariable, variables });
    }

    const frontEnvConfigurationChanged = `${prefix}_FRONT_ENV_CONFIGURATION` in differing;

    const plan = planDeployKey({
      fingerprintVariable: variables[fingerprintName],
      secretExists: secretNames.includes(keyName),
      serverEntryFingerprint: serverFingerprint,
    });
    if (plan === 'keep') {
      return frontEnvConfigurationChanged;
    }

    const candidate = this.secrets.deployKeys.get(environment.name);
    if (candidate?.fingerprint !== serverFingerprint) {
      throw new Error(
        `${remote.host} holds a deploy key for ${identity} that GitHub does not, and it is not the one generated for this run.`,
      );
    }

    // The fingerprint is the commit marker: it is written last, after the secret.
    await this.cicd.setSecrets({ repo, secrets: { [keyName]: candidate.privateKey } });
    await this.cicd.setVariables({ repo, variables: { [fingerprintName]: candidate.fingerprint } });
    run.items.push(
      { area: 'github', description: `set secret ${keyName}` },
      { area: 'github', description: `set variable ${fingerprintName}` },
    );

    return frontEnvConfigurationChanged;
  }

  /**
   * An environment that does not declare a runner leaves none behind. `<ENV>_DEPLOY_RUNNER` is the
   * CLI's own marker that a runner may exist, so it gates everything: without it no runner API is
   * called (the runner list requires repository admin, which a project that never used a runner may
   * not grant). The variable goes last, so a failure mid-way is retried by the next run.
   */
  private async removeRunner(
    run: Run,
    runner: { name: string; variable: string; variables: Record<string, string> },
  ): Promise<void> {
    if (!(runner.variable in runner.variables)) {
      return;
    }

    const { repo } = run.environment.project;
    const registered = await this.cicd.findRunnerByName({ name: runner.name, repo });
    if (registered) {
      await this.cicd.deleteRunner({ id: registered.id, repo });
      run.items.push({ area: 'github', description: `deregistered runner ${runner.name}` });
    }

    await this.cicd.deleteVariables({ names: [runner.variable], repo });
    run.items.push({ area: 'github', description: `deleted variable ${runner.variable}` });
  }

  private async ensureRegistryCredential(run: Run): Promise<void> {
    const { ghcrToken } = this.secrets;

    if (ghcrToken) {
      const owner = run.environment.project.repo.split('/')[0].toLowerCase();
      const result = await this.privileged(
        run,
        ['docker', 'login', REGISTRY, '--username', owner, '--password-stdin'],
        `${ghcrToken}\n`,
        undefined,
        LOGIN_TIMEOUT_MS,
      );
      this.assertSuccess(result, `docker login ${REGISTRY}`, run.remote);

      return;
    }

    const stored = await this.privileged(run, ['grep', '-q', `"${REGISTRY}"`, DOCKER_CONFIG]);
    if (stored.exitCode !== 0) {
      throw new Error(
        `${run.remote.host} has no ${REGISTRY} credential. Set CATALYST_GHCR_TOKEN to a classic token with read:packages.`,
      );
    }
  }

  /**
   * Creates or aligns the read-only role of the reporting engine inside the PostgreSQL container
   * (`docker exec -i <uuid> psql`, authenticated by the image's local socket). Two steps, both
   * judged by their marker: read the role's password verifier, then apply one script that changes
   * only what differs. Only a SCRAM verifier derived here reaches the container (on stdin), and only
   * when the stored verifier is not the one the password produces: the plaintext never leaves the CLI.
   */
  private async ensureReportsRole(
    run: Run,
    postgres: PostgresIdentity & { uuid: string },
    declaration: ReportsRoleDeclaration,
  ): Promise<void> {
    const argv = buildReportsRoleArgv({ container: postgres.uuid, database: postgres.database, user: postgres.user });
    const role = declaration.user;
    const failed = (what: string, result: RemoteRunResult): Error =>
      new Error(
        `${what} for the reporting role ${role} failed on ${run.remote.host} (exit ${result.exitCode}): ${firstError(result.stderr)}`,
      );

    let state = await this.privileged(run, argv, buildReadStateScript(role));
    for (let attempt = 1; state.exitCode !== 0 && isDatabaseStarting(state.stderr) && attempt < ROLE_ATTEMPTS; attempt++) {
      await this.sleep(ROLE_RETRY_DELAY_MS);
      state = await this.privileged(run, argv, buildReadStateScript(role));
    }

    if (state.exitCode !== 0) {
      throw failed('Reading the PostgreSQL role state', state);
    }

    const current = parseRoleState(state.stdout);
    const setPassword = !current.exists || !passwordMatches(current.verifier, declaration.password, role);
    const applied = await this.privileged(
      run,
      argv,
      buildApplyScript({
        database: postgres.database,
        mainUser: postgres.user,
        role,
        verifier: setPassword ? buildScramVerifier(declaration.password) : undefined,
      }),
    );

    if (applied.exitCode !== 0) {
      throw failed('Applying the PostgreSQL role', applied);
    }

    const outcome = parseApplyResult(applied.stdout);
    if (outcome !== 'unchanged') {
      run.items.push({ area: 'database', description: `${outcome} read-only role ${role}` });
    }
  }

  /**
   * Returns the application uuids and the already deployed applications whose configuration changed
   * (variables, or any PATCHed field such as a domain).
   */
  private async ensureResources(run: Run): Promise<{
    addressed: ApplicationResources;
    applications: AppUuids;
    appliesAtNextDeployment: ApplicationRole[];
    urls: { backend: string; frontend: string };
  }> {
    const { environment } = run;
    const servers = (await this.api(run, 'GET', 'servers')) as Array<{ is_coolify_host?: boolean; uuid: string }>;
    const server = servers.find((candidate) => candidate.is_coolify_host);
    if (!server) {
      throw new Error(`Coolify on ${run.remote.host} reports no server that is the Coolify host.`);
    }

    const projects = (await this.api(run, 'GET', 'projects')) as Named[];
    let projectUuid = projects.find((project) => project.name === environment.project.name)?.uuid;
    if (projectUuid === undefined) {
      const created = (await this.api(run, 'POST', 'projects', projectBody(environment))) as { uuid: string };
      projectUuid = created.uuid;
      run.items.push({ area: 'project', description: `created project ${environment.project.name}` });
    }

    const environments = (await this.api(run, 'GET', `projects/${projectUuid}/environments`)) as Named[];
    if (!environments.some((candidate) => candidate.name === environment.name)) {
      await this.api(run, 'POST', `projects/${projectUuid}/environments`, environmentBody(environment));
      run.items.push({ area: 'environment', description: `created environment ${environment.name}` });
    }

    const contents = (await this.api(run, 'GET', `projects/${projectUuid}/${environment.name}`)) as EnvironmentContents;
    const ids = { projectUuid, serverUuid: server.uuid };
    const databases = await this.ensureDatabases(run, ids, contents);

    const backend = await this.ensureApplication(
      run,
      'backend',
      ids,
      contents.applications.find((app) => app.name === applicationName(environment.name, 'backend')),
    );
    const frontend = await this.ensureApplication(
      run,
      'frontend',
      ids,
      contents.applications.find((app) => app.name === applicationName(environment.name, 'frontend')),
    );

    await this.ensureStorages(run, backend.uuid);
    const variablesChanged = await this.ensureVariables(run, backend, databases);

    // Only an application that was already deployed has something waiting for its next deployment.
    const appliesAtNextDeployment: ApplicationRole[] = [];
    if (!backend.created && (backend.patched || variablesChanged) && (await this.hasFinishedDeployment(run, backend.uuid))) {
      appliesAtNextDeployment.push('backend');
    }

    if (!frontend.created && frontend.patched && (await this.hasFinishedDeployment(run, frontend.uuid))) {
      appliesAtNextDeployment.push('frontend');
    }

    return {
      addressed: {
        backendUuid: backend.uuid,
        ...(databases.postgres && { postgresUuid: databases.postgres.uuid }),
      },
      applications: { backend: backend.uuid, frontend: frontend.uuid },
      appliesAtNextDeployment,
      urls: { backend: backend.url, frontend: frontend.url },
    };
  }

  private async ensureStorages(run: Run, applicationUuid: string): Promise<void> {
    const storages = (await this.api(run, 'GET', `applications/${applicationUuid}/storages`)) as {
      persistent_storages: Array<{ mount_path: string }>;
    };

    for (const volume of UPLOAD_VOLUMES) {
      if (!storages.persistent_storages.some((storage) => storage.mount_path === volume.mountPath)) {
        await this.api(run, 'POST', `applications/${applicationUuid}/storages`, storageBody(volume));
        run.items.push({ area: 'storage', description: `created volume ${volume.name} at ${volume.mountPath}` });
      }
    }
  }

  private async ensureVariables(
    run: Run,
    backend: { uuid: string },
    databases: Awaited<ReturnType<CoolifyApplicationAdapter['ensureDatabases']>>,
  ): Promise<boolean> {
    const { environment } = run;
    const decrypted = this.secrets.runtime.get(environment.name);
    if (decrypted === undefined) {
      throw new Error(`No runtime configuration was read for the environment ${environment.name}.`);
    }

    const source = this.secrets.oauth.get(environment.name);
    if (source === undefined) {
      throw new Error(`No OAuth key pair was read for the environment ${environment.name}.`);
    }

    const rows = (await this.api(run, 'GET', `applications/${backend.uuid}/envs`)) as EnvRow[];
    const oauth = 'missing' in source ? this.oauthWhenMissingLocally(environment.name, source, rows) : source;

    const desired = desiredVariables({
      decrypted,
      oauth,
      postgres: databases.postgres,
      redis: databases.redis,
      target: environment,
    });
    const diff = diffVariables(desired, rows);

    if (diff.upserts.length > 0) {
      await this.api(run, 'PATCH', `applications/${backend.uuid}/envs/bulk`, { data: diff.upserts });
    }

    for (const removal of diff.removals) {
      for (const uuid of removal.uuids) {
        await this.api(run, 'DELETE', `applications/${backend.uuid}/envs/${uuid}`);
      }
    }

    run.items.push(...diff.items);

    return diff.items.length > 0;
  }

  /**
   * Every stored secret is encrypted with the OAuth pair, so replacing the one the backend holds
   * makes them all undecryptable. A pair absent from the laptop is therefore generated only when
   * the backend has none; otherwise the run stops before any variable is written. The message
   * carries paths, never key material.
   */
  private oauthWhenMissingLocally(environmentName: string, source: MissingOauthKeys, rows: EnvRow[]): OauthKeys {
    const held = rows.some((row) => !row.is_preview && row.key === 'OAUTH_PRIVATE_KEY');
    if (held) {
      throw new Error(
        `The environment ${environmentName} already holds OAuth keys in Coolify, but ${source.missing.paths.join(' and ')} ` +
          `${source.missing.paths.length === 1 ? 'does' : 'do'} not exist, and generating a new pair would make every stored secret undecryptable. ` +
          `Run provision from the checkout that holds the key pair of ${environmentName}, or copy that pair, and not the one of another environment, to those paths. ` +
          `Do not create them with "catalyst keys --env ${environmentName}": the next run would upload the new pair over the one in use. ` +
          'The README of @aurorajs.dev/catalyst-cli ("The OAuth key pair of each environment") explains how to identify a pair by its kid.',
      );
    }

    return source.missing.generate();
  }

  /**
   * An application counts as deployed once one of its deployments finished. `status` and
   * `last_online_at` do not prove it: Coolify sets `last_online_at` on an application that was
   * never deployed.
   */
  private async hasFinishedDeployment(run: Run, uuid: string): Promise<boolean> {
    const result = (await this.api(run, 'GET', `deployments/applications/${uuid}`)) as {
      deployments: Array<{ status: string }>;
    };

    return result.deployments.some((deployment) => deployment.status === 'finished');
  }

  /** Runs a command as root. `what` turns a non-zero exit into an error; without it the caller reads the exit code. */
  private async privileged(
    run: Run,
    argv: string[],
    stdin?: string,
    what?: string,
    timeoutMs = PROBE_TIMEOUT_MS,
  ): Promise<RemoteRunResult> {
    const result = await this.remoteShell.run({
      argv: [...run.privilege.prefix, ...argv],
      stdin: stdin === undefined && !run.privilege.stdinHead ? undefined : `${run.privilege.stdinHead}${stdin ?? ''}`,
      target: run.remote,
      timeoutMs,
    });

    if (what) {
      this.assertSuccess(result, what, run.remote);
    }

    return result;
  }

  /** The content of a root-readable file, or `undefined` when it does not exist. */
  private async readFile(run: Run, argv: string[]): Promise<string | undefined> {
    const result = await this.privileged(run, argv);

    if (result.exitCode === FILE_MISSING_EXIT) {
      return undefined;
    }

    this.assertSuccess(result, `Reading ${argv.at(-1)}`, run.remote);

    return result.stdout;
  }

  private async readFqdn(run: Run, uuid: string, name: string): Promise<string> {
    const application = (await this.api(run, 'GET', `applications/${uuid}`)) as { fqdn?: string };

    return requireFqdn(application.fqdn, name);
  }
}

/** A generated domain is the application's public URL: no fqdn from Coolify means no URL to print or compile in. */
function requireFqdn(fqdn: unknown, applicationName: string): string {
  if (typeof fqdn !== 'string' || fqdn === '') {
    throw new Error(`Coolify returned no fqdn for the application ${applicationName}, so it has no generated public URL.`);
  }

  return fqdn;
}
