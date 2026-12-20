import { Socket } from 'node:net';

import type { RemoteTarget } from '../ports/remote-shell.port.ts';

import { quoteRemoteArg } from './ssh-args.ts';

const DASHBOARD_PORTS = [8000, 6001, 6002];
const PROBE_TIMEOUT_MS = 5000;

/** Resolves `true` when the port accepts a connection; refusal and timeout both resolve `false`. */
export type TcpProbe = (
  host: string,
  port: number,
  timeoutMs: number,
) => Promise<boolean>;

export const tcpProbe: TcpProbe = (host, port, timeoutMs) =>
  new Promise((resolve) => {
    const socket = new Socket();
    const finish = (open: boolean): void => {
      socket.destroy();
      resolve(open);
    };

    socket.setTimeout(timeoutMs);
    socket.once('connect', () => finish(true));
    socket.once('timeout', () => finish(false));
    socket.once('error', () => finish(false));
    socket.connect(port, host);
  });

/**
 * Probes the server from this machine: the declared SSH port must accept a connection and the
 * Coolify dashboard ports must not. Returns one message per violation.
 */
export async function probePorts(
  host: string,
  sshPort: number,
  probe: TcpProbe = tcpProbe,
): Promise<string[]> {
  const violations: string[] = [];

  if (!(await probe(host, sshPort, PROBE_TIMEOUT_MS))) {
    violations.push(`TCP ${sshPort} on ${host} is not reachable but must be open.`);
  }

  const dashboardStates = await Promise.all(
    DASHBOARD_PORTS.map((port) => probe(host, port, PROBE_TIMEOUT_MS)),
  );
  for (const [index, open] of dashboardStates.entries()) {
    if (open) {
      violations.push(
        `TCP ${DASHBOARD_PORTS[index]} on ${host} is open from outside but must be closed.`,
      );
    }
  }

  return violations;
}

/** The SSH command that reaches the Coolify dashboard without opening any port in the firewall. */
export function buildTunnelCommand(
  target: Pick<RemoteTarget, 'host' | 'port' | 'privateKeyPath' | 'user'>,
): string {
  const forwards = DASHBOARD_PORTS.map(
    (port) => `-L ${port}:localhost:${port}`,
  ).join(' ');

  return `ssh -N -i ${quoteRemoteArg(target.privateKeyPath)} -p ${target.port} ${forwards} ${target.user}@${target.host}`;
}
