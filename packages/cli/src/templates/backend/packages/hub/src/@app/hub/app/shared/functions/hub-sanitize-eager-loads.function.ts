import { QueryStatement } from '@aurorajs.dev/core-back';

/**
 * Strip every eager-load key from a QueryStatement without mutating the original:
 * `include` (legacy Sequelize shape — defense in depth against old callers) and
 * `relations` (the Aurora Query DSL eager-load block the Drizzle engine honors).
 *
 * Shared across every hub/app read path (get / find / findById / paginate) so a
 * client can never eager-load OAuthApplication through any of them — the
 * `secret` field is `type: 'password'` (bcrypt-hashed at rest), so an
 * eager-loaded application row exposes a hash rather than plaintext, but the
 * hub launchpad reads have no legitimate need to eager-load application at
 * all (BR-HUB-APP-016). `where` / `order` / `limit` / `offset` are preserved;
 * only the eager-load keys drop.
 */
export function hubSanitizeEagerLoads(
  // `include` is not part of `QueryStatement` (the DSL carries no
  // ORM-specific keys) — it is accepted here EXPLICITLY as the legacy shape
  // this function exists to strip (defense in depth against old callers).
  statement: (QueryStatement & { include?: unknown }) | undefined,
): QueryStatement | undefined {
  if (!statement) return statement;
  const safe = { ...statement };
  delete safe.include;
  delete safe.relations;
  return safe;
}
