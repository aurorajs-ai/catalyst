/**
 * Port: IAccountCacheInvalidator
 *
 * Capability exposed by the authentication module (supplier) to any consumer that needs
 * to evict a cached JWT account entry. Owned by the supplier because the cache-key
 * convention (`jwt-account:<accountId>`) belongs here — consumers must NOT hardcode it.
 *
 * Pattern: zero-leak cross-BC port.
 * See `.claude/skills/catalyst-cross-bounded-context-ports/SKILL.md`.
 */
export interface IAccountCacheInvalidator {
  /**
   * Evicts the `jwt-account:<accountId>` cache entry so the next request reloads
   * fresh permissions from the database. No-op when the entry is absent (idempotent).
   */
  invalidate(accountId: string): Promise<void>;
}
