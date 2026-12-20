import type { BackupDestination } from '../domain/backup-declaration.ts';
import type { DeployKeyEntry } from '../domain/deploy-key.ts';
import type { CoolifyServerTarget } from '../domain/deployment-resolver.ts';

/** The role whose changes alter how the developer reaches the server. */
export const SSH_AREA = 'ssh';

/** One thing the server layer changed (provision) or would change (audit). */
export interface PlatformItem {
  /** The playbook role that owns the item, e.g. `ssh`, `firewall`, `coolify`. */
  area: string;
  description: string;
}

/** What the run asks for beyond the declared state: an action, not a declaration. */
export interface EnsureOptions {
  /** The declared destination: its host key (public) reaches the server for an sftp destination. */
  backupDestination?: BackupDestination;
  /** Public keys the deploy account must accept, exactly these. Absent means none. */
  deployKeys?: DeployKeyEntry[];
  /** Run the full `apt upgrade: dist` besides the security updates; it can upgrade Docker and restart every container. */
  fullUpgrade: boolean;
}

export interface AuditOptions {
  /** The same declaration `ensurePlatform` received, so the audit judges the same state. */
  backupDestination?: BackupDestination;
  /** The keys read from the server: the audit judges the entry options and extra lines, not the key material. */
  deployKeys?: DeployKeyEntry[];
}

export interface PlatformResult {
  changed: PlatformItem[];
}

export interface PlatformAudit {
  drifted: PlatformItem[];
}

/**
 * Port for bringing a server to the state `aurora.yaml` declares and for
 * comparing it against that state. It speaks intent (ensure, audit): how the
 * state is reached (Ansible, scripts) stays inside the adapter, so the service
 * never sees the engine.
 *
 * Secrets (sudo password, Coolify admin password) are supplied to the adapter
 * when it is built, never through these methods, and they are never part of a
 * result or an error message.
 *
 * `ensurePlatform` rejects when the target is unsupported, another run holds
 * the server, or the server cannot reach the declared state. It applies only
 * the security updates unless `options.fullUpgrade` is set. `auditPlatform`
 * changes nothing on the layer it evaluates.
 */
export interface PlatformPort {
  auditPlatform(target: CoolifyServerTarget, options?: AuditOptions): Promise<PlatformAudit>;
  ensurePlatform(target: CoolifyServerTarget, options?: EnsureOptions): Promise<PlatformResult>;
  /** The deploy keys the server holds now; none when it was never provisioned. */
  readDeployKeys(target: CoolifyServerTarget): Promise<DeployKeyEntry[]>;
}
