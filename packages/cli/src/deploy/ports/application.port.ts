import type { ApplicationRole } from '../domain/coolify-desired-state.js';
import type { CoolifyEnvironmentTarget } from '../domain/deployment-resolver.js';
import type { PlatformItem } from './platform.port.js';

export interface ApplicationResult {
  /**
   * The applications that had already been deployed and whose configuration (variables or any
   * PATCHed field, a domain included) changed: it applies at the next deployment of each.
   */
  appliesAtNextDeployment: ApplicationRole[];
  /**
   * The subset of those whose change is baked into the image at build time (the frontend's
   * `env_configuration`): only a push that changes the application's folder applies it, a
   * redeploy from the Coolify dashboard does not.
   */
  appliesOnlyByPush: ApplicationRole[];
  /** Everything the run created or changed, by layer area. Labels carry names, never values. */
  changed: PlatformItem[];
  /**
   * Public URL of each application: `https://<domain>` when declared. When no domain is declared it is
   * the value Coolify returns: `http://<application uuid>.<server IPv4>.sslip.io`, plain HTTP.
   */
  urls: { backend: string; frontend: string };
}

/**
 * Port for the application layer of one environment: the project, its
 * databases, the two applications, their variables and the deploy trigger.
 * It speaks intent, so how a platform (Coolify) is driven stays in the adapter.
 *
 * Secret contract: every secret (decrypted runtime variables, OAuth keys,
 * registry token, deploy keys) comes in through the adapter's constructor,
 * never through this method, and no secret is ever part of a result, a log
 * line or an error message.
 *
 * `ensureApplications` is idempotent: a second run against an unchanged state
 * reports no change and writes nothing. It never deletes a resource. It rejects
 * when a resource cannot reach the declared state.
 */
export interface ApplicationPort {
  ensureApplications(target: CoolifyEnvironmentTarget): Promise<ApplicationResult>;
}
