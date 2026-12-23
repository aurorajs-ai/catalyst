/**
 * Supplier-side write port: bulk-upsert `tools/key-value` records as part of a
 * consumer BC's boot-time seeding. Key-values are `tools` data the consumer needs
 * stored, so this is a port; a BC's own IAM bounded context and permissions are a
 * `BoundedContextDeclaration` instead.
 *
 * Write port: consumers have no domain vocabulary for "key-value config", they
 * relay seed data that semantically belongs to `tools`. The DTO reuses the
 * supplier's GraphQL input type verbatim (`ToolsCreateKeyValueInput` from
 * `@api/graphql`) — no local near-duplicate interface (HR-ACL-002).
 *
 * Port lives under `@bridges/tools/key-value/ports/` (supplier territory) —
 * write ports live in the supplier's territory per the cross-BC ports skill.
 *
 * See `.claude/skills/catalyst-cross-bounded-context-ports/SKILL.md`.
 */
import type { ToolsCreateKeyValueInput } from '@api/graphql.js';
import type { RepositoryOptions } from '@aurorajs.dev/core-back';

export interface IToolsKeyValueSeeder {
  /**
   * Bulk-upserts key-value records. `options` carries the upsert conflict
   * strategy (e.g. `conflictTarget: ['id']`, `conflictUpdateFields: [...]`),
   * threaded through to the Drizzle repository's `insert(...).onConflictDoUpdate(...)`.
   */
  seedAll(items: ToolsCreateKeyValueInput[], options: RepositoryOptions): Promise<void>;
}
