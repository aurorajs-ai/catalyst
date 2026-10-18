import { randomBytes } from 'node:crypto';

import type { Privilege } from '../domain/privilege.js';
import type { RemoteShellPort, RemoteTarget } from '../ports/remote-shell.port.js';

import {
  assertRevoked,
  buildRevokeCommand,
  buildSessionTokenCommand,
  parseSessionToken,
  type TokenAbility,
} from '../domain/coolify-token.js';
import { parsePreflight, PREFLIGHT_PROBE_SCRIPT } from '../domain/preflight.js';
import { privilegeFor } from '../domain/privilege.js';

const TIMEOUT_MS = 60_000;

/**
 * How a command reaches root on the server. A password-protected sudo without
 * `CATALYST_SUDO_PASSWORD`, or no sudo at all, stops here with the reason.
 */
export async function detectPrivilege(
  shell: RemoteShellPort,
  target: RemoteTarget,
  sudoPassword: string | undefined,
): Promise<Privilege> {
  const result = await shell.run({
    argv: ['sh', '-c', PREFLIGHT_PROBE_SCRIPT],
    target,
    timeoutMs: TIMEOUT_MS,
  });

  if (result.exitCode !== 0) {
    throw new Error(`The preflight probe failed on ${target.host} (exit ${result.exitCode}).`);
  }

  const { sudo } = parsePreflight(result.stdout);
  if (sudo === 'unavailable') {
    throw new Error(`The SSH user of ${target.host} is not root and cannot use sudo.`);
  }

  if (sudo === 'password-required' && !sudoPassword) {
    throw new Error(`sudo asks for a password on ${target.host}. Set CATALYST_SUDO_PASSWORD to the SSH user's sudo password.`);
  }

  return privilegeFor(sudo, sudoPassword);
}

/** A per-run Coolify API token: used for one run, then revoked by id. */
export interface CoolifySession {
  id: string;
  token: string;
}

/**
 * Issues a per-run token with exactly `abilities`, through tinker on the server. tinker exits 0 even
 * when its PHP throws, so success is the `TOKEN=` marker, never the exit code. The sudo password,
 * when needed, is the first stdin line; the token comes back on stdout and goes nowhere but the
 * caller's stdin.
 */
export async function openSession(
  shell: RemoteShellPort,
  target: RemoteTarget,
  privilege: Privilege,
  abilities: readonly TokenAbility[],
): Promise<CoolifySession> {
  const name = `catalyst-provision-${randomBytes(6).toString('hex')}`;
  const result = await shell.run({
    argv: [...privilege.prefix, ...buildSessionTokenCommand(name, abilities)],
    stdin: privilege.stdinHead || undefined,
    target,
    timeoutMs: TIMEOUT_MS,
  });

  return parseSessionToken(result.stdout);
}

/** Revokes the token. The deletion prints the rows it removed: anything but 1 is a failed revoke. */
export async function closeSession(
  shell: RemoteShellPort,
  target: RemoteTarget,
  privilege: Privilege,
  id: string,
): Promise<void> {
  const result = await shell.run({
    argv: [...privilege.prefix, ...buildRevokeCommand(id)],
    stdin: privilege.stdinHead || undefined,
    target,
    timeoutMs: TIMEOUT_MS,
  });

  assertRevoked(result.stdout);
}
