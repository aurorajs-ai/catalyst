import type { QueryStatement } from '../../../domain/persistence/query-dsl';
import { MaskedPropertyQueryExemption } from './masked-property-exemption';
/**
 * The single entry point of the masked-property query guard (design D1). Called from every
 * `composeStatement*Hook` / `countStatementPaginateHook` default AND from every write path that
 * accepts a `queryStatement`/`constraint`, through
 * `DrizzleRepositoryBase.assertQueryAvoidsMaskedProperties`. Walks the FULLY MERGED statement's
 * `where`, `order`, `aggregation`, and `relations` blocks and throws {@link MaskedPropertyQueryError}
 * the first time it finds a reference to a `secret`/`password` property the exemption does not
 * cover.
 *
 * An `aggregateName` with no registered `FieldSchema` is not walked at all. The application
 * registers EVERY aggregate (a masked property is reachable by relation from a parent that
 * declares none), so that branch is reached only by an aggregate the application never declared —
 * and the D5 contract test fails CI when one appears.
 */
export declare function assertNoMaskedPropertyReferences(aggregateName: string, queryStatement: QueryStatement | undefined, exemption?: MaskedPropertyQueryExemption): void;
//# sourceMappingURL=masked-property-query.guard.d.ts.map