import type { QueryStatement } from '../../../query-dsl';

export interface FetchVariables {
  readonly query?: QueryStatement;
  readonly constraint?: QueryStatement;
  readonly headers?: Record<string, string>;
}

export interface FindByIdVariables {
  readonly constraint?: QueryStatement;
  readonly headers?: Record<string, string>;
}
