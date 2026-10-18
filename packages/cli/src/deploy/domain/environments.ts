import type { AuroraConfig } from './config.js';

export function resolveEnvironments(
  config: AuroraConfig,
  envFlag?: string,
): string[] {
  if (envFlag) {
    if (!config.environments.has(envFlag)) {
      const available = [...config.environments.keys()].join(', ');
      throw new Error(
        `Environment "${envFlag}" not found. Available: ${available}`,
      );
    }

    return [envFlag];
  }

  return [...config.environments.keys()];
}
