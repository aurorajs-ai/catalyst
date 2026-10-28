const SHARED_REDIS_PORT = 6379;
const THROWAWAY_DATABASE_SUFFIX = '_load';

/**
 * Refuses to let a load spec run against shared infrastructure. A load spec writes thousands of
 * rows and hundreds of queue jobs: it must only ever see a throwaway Redis (any port but the
 * shared 6379) and a throwaway database copy (name ending in `_load`).
 *
 * It checks the EFFECTIVE values, the ones the app will connect with: AppModule's ConfigModule
 * merges `backend/.env` into the environment before the guard runs and never overrides a variable
 * already set, so the shell wins over `.env`. An unset REDIS_PORT would fall back to 6379 inside
 * the app, hence it is refused too, wherever the value came from.
 */
export function assertLoadInfrastructure(env: Readonly<Record<string, string | undefined>>): void {
  const problems: string[] = [];

  const redisPort = env.REDIS_PORT?.trim();
  if (!redisPort || Number(redisPort) === SHARED_REDIS_PORT) {
    problems.push(
      `REDIS_PORT must be set to a throwaway Redis port (not ${SHARED_REDIS_PORT}), got "${env.REDIS_PORT ?? ''}"`,
    );
  }

  const database = env.DATABASE_SCHEMA?.trim();
  if (!database?.endsWith(THROWAWAY_DATABASE_SUFFIX)) {
    problems.push(
      `DATABASE_SCHEMA (the database name) must end in "${THROWAWAY_DATABASE_SUFFIX}", got "${env.DATABASE_SCHEMA ?? ''}"`,
    );
  }

  if (problems.length > 0) {
    throw new Error(
      `Load specs refuse to run against shared infrastructure:\n- ${problems.join('\n- ')}\nSee backend/test/load/README.md.`,
    );
  }
}
