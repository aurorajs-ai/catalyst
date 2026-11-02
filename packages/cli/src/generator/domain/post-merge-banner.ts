/**
 * The text `catalyst add` and `catalyst upgrade` print after the merge. It names classified steps
 * only (`db:generate` per changed package, the required `.env` keys still missing, the tools SQL
 * scripts the merge added) and carries no package-specific text. Pure: no I/O.
 */

import type { ToolsSqlScripts } from './package-env.js';

export interface PostMergeBannerInput {
  /** Packages whose rendering changed in the merge. */
  changedPackages: string[];
  /** Required (`null`) keys missing or empty in `backend/.env`. */
  missingEnvKeys: string[];
  scripts: ToolsSqlScripts;
}

/** The banner, or an empty string when there is nothing to name. */
export function formatPostMergeBanner(input: PostMergeBannerInput): string {
  const { changedPackages, missingEnvKeys, scripts } = input;
  const lines: string[] = [];

  if (changedPackages.length > 0) {
    lines.push('Generate the schema migrations (nothing was generated or applied):');
    for (const name of changedPackages) lines.push(`  pnpm db:generate --name ${name}`);
  }

  if (missingEnvKeys.length > 0) {
    lines.push('Set these required keys in backend/.env:');
    for (const key of missingEnvKeys) lines.push(`  ${key}`);
  }

  if (scripts.migrations.length > 0 || scripts.procedures.length > 0) {
    lines.push('Tools SQL scripts added by the merge:');
    for (const name of scripts.migrations) lines.push(`  migration ${name}`);
    for (const name of scripts.procedures) lines.push(`  procedure ${name}`);
    lines.push(
      'Activate each registered record, then run POST /tools/migration/run-scripts and POST /tools/procedure/run-scripts.',
    );
  }

  return lines.join('\n');
}

/** What a conflicted merge leaves undone, to run once the conflicts are resolved and committed. */
export function formatSkippedPostMergeSteps(): string {
  return [
    'The post-merge steps did not run. After resolving the conflicts and committing, run:',
    '  pnpm install',
    '  pnpm back:graphql:types',
    '  pnpm br:generate',
    '  pnpm db:generate --name <package> for each package that changed',
    'and set in backend/.env the keys the added packages require.',
  ].join('\n');
}
