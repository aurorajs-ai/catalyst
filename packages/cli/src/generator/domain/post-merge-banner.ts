/**
 * The text `catalyst add` and `catalyst upgrade` print after the merge. It names classified steps
 * only (`db:generate` per changed package, the required `.env` keys still missing, the tools SQL
 * scripts the merge added) and carries no package-specific text. Pure: no I/O.
 */

import type { ToolsSqlScripts } from './package-env.ts';

export interface PostMergeBannerInput {
  /** Packages whose rendering changed in the merge. */
  changedPackages: string[];
  /** Required (`null`) keys missing or empty in `backend/.env`. */
  missingEnvKeys: string[];
  scripts: ToolsSqlScripts;
}

function migrationLines(changedPackages: string[]): string[] {
  if (changedPackages.length === 0) return [];

  return [
    'Generate the schema migrations (nothing was generated or applied):',
    ...changedPackages.map((name) => `  pnpm db:generate --name ${name}`),
  ];
}

function toolsScriptLines(scripts: ToolsSqlScripts): string[] {
  if (scripts.migrations.length === 0 && scripts.procedures.length === 0) return [];

  return [
    'Tools SQL scripts added by the merge:',
    ...scripts.migrations.map((name) => `  migration ${name}`),
    ...scripts.procedures.map((name) => `  procedure ${name}`),
    'Activate each registered record, then run POST /tools/migration/run-scripts and POST /tools/procedure/run-scripts.',
  ];
}

/** The banner, or an empty string when there is nothing to name. */
export function formatPostMergeBanner(input: PostMergeBannerInput): string {
  const { changedPackages, missingEnvKeys, scripts } = input;
  const lines: string[] = [...migrationLines(changedPackages)];

  if (missingEnvKeys.length > 0) {
    lines.push('Set these required keys in backend/.env:');
    for (const key of missingEnvKeys) lines.push(`  ${key}`);
  }

  lines.push(...toolsScriptLines(scripts));

  return lines.join('\n');
}

export interface PendingPostMergeInput {
  /** Packages whose rendering changed: each gets its `db:generate` line. */
  changedPackages: string[];
  /** Why the steps are pending: the first line of the output. */
  leadIn: string;
  /** Required (`null`) keys missing or empty in `backend/.env`. */
  requiredEnvKeys: string[];
  /** Tools SQL scripts the rendering added. */
  scripts: ToolsSqlScripts;
  /** Commands still to run, in order. */
  steps: string[];
  /** Keys with a value that `backend/.env` lacks, to write as given. */
  valuedEnvKeys: Record<string, string>;
}

/**
 * What a conflicted merge or a failed post-merge step leaves undone: the commands still to run, the
 * packages to migrate, the `.env` keys of the installed packages and the tools SQL scripts, so the
 * developer can finish by hand.
 */
export function formatPendingPostMergeSteps(input: PendingPostMergeInput): string {
  const { changedPackages, leadIn, requiredEnvKeys, scripts, steps, valuedEnvKeys } = input;
  const lines = [leadIn];

  for (const step of steps) lines.push(`  ${step}`);
  lines.push(...migrationLines(changedPackages));

  const valued = Object.entries(valuedEnvKeys);

  if (valued.length > 0) {
    lines.push('Add these keys to backend/.env:');
    for (const [key, value] of valued) lines.push(`  ${key}=${value}`);
  }

  if (requiredEnvKeys.length > 0) {
    lines.push('Set a value for these required keys in backend/.env:');
    for (const key of requiredEnvKeys) lines.push(`  ${key}`);
  }

  lines.push(...toolsScriptLines(scripts));

  return lines.join('\n');
}
