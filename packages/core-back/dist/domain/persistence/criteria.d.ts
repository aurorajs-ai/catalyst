import { CQMetadata } from '../types';
import { QueryStatement } from './query-dsl';
/**
 * The criteria port — translates an Aurora Query DSL statement into whatever
 * shape the active persistence engine executes, and merges query/constraint
 * statements at the DSL level.
 *
 * Generic over the translation result (F5): `implements()` does NOT return a
 * DSL statement — it returns the ENGINE's translation (e.g. Drizzle's
 * `DrizzleQueryTranslation` descriptor). Before F5 the port lied about this
 * (returned the all-`any` legacy `QueryStatement`, and later a plain
 * `QueryStatement` that forced an `as unknown as` bridge at the seam);
 * the `TTranslation` parameter lets each adapter declare its real output type
 * with zero casts. `TStatement` defaults to the DSL — the only wire contract
 * consumers compose. Declared as an abstract class (not an interface) so it
 * doubles as the NestJS injection token; generics are erased at runtime, so
 * `provide: ICriteria` keeps working unchanged.
 */
export declare abstract class ICriteria<TStatement = QueryStatement, TTranslation = TStatement> {
    abstract implements(queryStatement?: TStatement, cQMetadata?: CQMetadata): TTranslation;
    abstract mergeQueryConstraintStatement(query: TStatement, constraint: TStatement): TStatement;
}
//# sourceMappingURL=criteria.d.ts.map