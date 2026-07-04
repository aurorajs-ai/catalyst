/**
 * IAM bootstrap identity constants — the canonical IDs of the bootstrap
 * Administrator account/role created by `IamBootstrapSeeder` (@api/iam).
 * Must match `OAuthBootstrapSeeder`'s counterparts. Override with env vars
 * before first production deployment.
 *
 * LEAF FILE — deliberately imports NOTHING from the project. Consumers outside
 * the iam BC (e.g. `hub-create-app.handler`, `hub-per-app-permission.seeder`)
 * import via the `@app/iam/shared` barrel (or this file directly), never the
 * seeder — the seeder import re-creates the `@app` → `@api` cycle: that
 * reverse-layer import closed a module-load cycle under Jest's ordering,
 * surfacing as NestJS's misleading "A circular dependency has been detected
 * inside HubModule" (an `undefined` entry in a providers array).
 * The seeder re-exports these for its own consumers (e2e specs).
 */
export const BOOTSTRAP_ADMIN_ACCOUNT_ID =
  process.env.BOOTSTRAP_ADMIN_ACCOUNT_ID ?? 'a0000000-0000-4000-8000-000000000001';

export const BOOTSTRAP_ADMIN_ROLE_ID =
  process.env.BOOTSTRAP_ADMIN_ROLE_ID ?? 'a0000000-0000-4000-8000-000000000003';
