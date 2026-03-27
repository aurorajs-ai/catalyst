import { execFileSync } from 'node:child_process';

// ─── Types ─────────────────────────────────────────────────────────

export type GitRunner = (args: string[]) => string;

export interface TriggerResult {
  environment: string;
  message?: string;
  ref: string;
  source: string;
  status: 'pushed' | 'skipped';
}

// ─── Default runner ────────────────────────────────────────────────

const defaultRunner: GitRunner = (args) =>
  execFileSync('git', args, { encoding: 'utf8', stdio: 'pipe' });

// ─── Trigger deploy ────────────────────────────────────────────────

export function triggerDeploy(options: {
  dryRun: boolean;
  environment: string;
  runner?: GitRunner;
  source: string;
}): TriggerResult {
  const { dryRun, environment, runner = defaultRunner, source } = options;
  const ref = `environments/${environment}`;
  const refspec = `${source}:${ref}`;

  if (dryRun) {
    return {
      environment,
      message: `git push origin ${refspec}`,
      ref,
      source,
      status: 'skipped',
    };
  }

  try {
    runner(['push', 'origin', refspec]);
  } catch (error) {
    const stderr =
      error instanceof Error && 'stderr' in error
        ? String((error as NodeJS.ErrnoException & { stderr: unknown }).stderr)
        : String(error);
    throw new Error(
      `Deploy failed for environment "${environment}": ${stderr}`,
    );
  }

  return { environment, ref, source, status: 'pushed' };
}
