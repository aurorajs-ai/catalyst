import { existsSync, readFileSync } from 'node:fs';
import { join } from 'node:path';

import type { DeploymentPlan } from './model.js';

import { readOrGenerateOauthKeys } from './oauth-keys.js';

export interface ResolveResult {
  keysGenerated: boolean;
  warnings: string[];
}

export function resolvePlanFiles(plan: DeploymentPlan): ResolveResult {
  const warnings: string[] = [];
  let keysGenerated = false;

  // ─── Nginx directives (all targets) ──────────────────────────────
  if (!plan.skipHosting) {
    const nginxPath = join(plan.dir, 'nginx.conf');

    if (existsSync(nginxPath)) {
      plan.nginxDirectives = readFileSync(nginxPath, 'utf8');
    }
  }

  if (plan.skipCicd) {
    return { keysGenerated, warnings };
  }

  if (plan.target === 'back') {
    const oauth = readOrGenerateOauthKeys(plan.dir);

    keysGenerated = oauth.generated;
    plan.oauthPrivateKey = oauth.privateKey;
    plan.oauthPublicKey = oauth.publicKey;

    if (plan.dotEnvEnc) {
      const dotEnvPath = join(plan.dir, plan.dotEnvEnc);

      if (existsSync(dotEnvPath)) {
        plan.dotEnv = readFileSync(dotEnvPath, 'utf8');
      } else {
        warnings.push(`Encrypted .env not found: ${dotEnvPath}`);
      }
    }

    plan.sopsAgeKey = process.env.SOPS_AGE_SECRET_KEY;

    if (!plan.sopsAgeKey) {
      warnings.push('SOPS_AGE_SECRET_KEY environment variable not set');
    }
  }

  return { keysGenerated, warnings };
}
