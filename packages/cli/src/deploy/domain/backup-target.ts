import type { BackupCopy } from './backup-entry-point.js';
import type { AuroraConfig } from './config.js';
import type { CoolifyEnvironmentTarget } from './deployment-resolver.js';

import { resolveDeployment } from './deployment-resolver.js';

/**
 * The environment a `catalyst backup` command acts on. It must declare backups under a coolify
 * provider, and the whole declaration is validated, so a bad `aurora.yaml` stops the command
 * before any remote call. Reads no secret.
 */
export function resolveBackupTarget(config: AuroraConfig, environment: string): CoolifyEnvironmentTarget {
  const declared = config.environments.get(environment);
  if (!declared) {
    throw new Error(`Environment "${environment}" not found. Available: ${[...config.environments.keys()].join(', ')}`);
  }

  const provider = config.deployment?.provider;
  if (provider !== 'coolify') {
    throw new Error(`Backups need deployment.provider "coolify"; it is ${provider ? `"${provider}"` : 'not declared'}.`);
  }

  if (declared.backups === undefined) {
    throw new Error(`The environment ${environment} has no backups: declare environments.${environment}.backups in aurora.yaml.`);
  }

  const deployment = resolveDeployment(config, [environment]);
  if (deployment.provider !== 'coolify') {
    throw new Error('Backups need deployment.provider "coolify".');
  }

  return deployment.servers[0].environments[0];
}

const UNITS = ['B', 'KiB', 'MiB', 'GiB', 'TiB'];

function formatBytes(bytes: number | undefined): string {
  if (bytes === undefined) {
    return '-';
  }

  let value = bytes;
  let unit = 0;
  while (value >= 1024 && unit < UNITS.length - 1) {
    value /= 1024;
    unit++;
  }

  return unit === 0 ? `${value} B` : `${value.toFixed(1)} ${UNITS[unit]}`;
}

/** `2026-10-17 03:00:05`: the UTC date of a copy. */
function formatUtc(date: Date): string {
  return date.toISOString().slice(0, 19).replace('T', ' ');
}

/** The lines of the copy table, in the order given (newest first). */
export function formatCopyTable(copies: BackupCopy[]): string[] {
  const rows = [
    ['ID', 'DATE (UTC)', 'SIZE', 'CONTENTS'],
    ...copies.map((copy) => [copy.id, formatUtc(copy.date), formatBytes(copy.bytes), copy.contents ?? '-']),
  ];
  const widths = rows[0].map((_, column) => Math.max(...rows.map((row) => row[column].length)));

  return rows.map((row) => row.map((cell, column) => cell.padEnd(widths[column])).join('  ').trimEnd());
}
