import { CQMetadata } from '../types';
import { QueryStatement } from './sql-statement/sql-statement';

export abstract class ICriteria {
  abstract implements(queryStatement?: QueryStatement, cQMetadata?: CQMetadata): QueryStatement;

  abstract mergeQueryConstraintStatement(
    query: QueryStatement,
    constraint: QueryStatement,
  ): QueryStatement;
}
