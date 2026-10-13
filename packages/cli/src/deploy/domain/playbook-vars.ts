import { fileURLToPath } from 'node:url';

import type { CoolifyServerTarget } from './deployment-resolver.js';

/**
 * The declarations the playbook reads as extra vars. Secrets are not here: they
 * travel on the standard input of the run, see `ansible/coolify-server/run-playbook.sh`.
 */
export interface PlaybookVars {
  automatic_reboot: false | string;
  coolify_admin_email: string;
  coolify_admin_username: string;
  coolify_version: string;
  docker_address_pool: string;
}

export function buildPlaybookVars(target: CoolifyServerTarget): PlaybookVars {
  return {
    automatic_reboot: target.automaticReboot,
    coolify_admin_email: target.admin.email,
    coolify_admin_username: target.admin.username,
    coolify_version: target.coolifyVersion,
    docker_address_pool: target.dockerAddressPool,
  };
}

/** `src/` and `dist/` sit at the same depth, so the package root is three levels up from either. */
export function resolveBundleDir(): string {
  return fileURLToPath(new URL('../../../ansible/coolify-server', import.meta.url));
}
