import type { CoolifyServerTarget } from '../domain/deployment-resolver.js';

/** The role whose changes alter how the developer reaches the server. */
export const SSH_AREA = 'ssh';

/** One thing the server layer changed (provision) or would change (audit). */
export interface PlatformItem {
  /** The playbook role that owns the item, e.g. `ssh`, `firewall`, `coolify`. */
  area: string;
  description: string;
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
 * the server, or the server cannot reach the declared state. `auditPlatform`
 * changes nothing on the layer it evaluates.
 */
export interface PlatformPort {
  auditPlatform(target: CoolifyServerTarget): Promise<PlatformAudit>;
  ensurePlatform(target: CoolifyServerTarget): Promise<PlatformResult>;
}
