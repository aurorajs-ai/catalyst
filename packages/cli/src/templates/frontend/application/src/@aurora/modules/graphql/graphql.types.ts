import type { GraphQLTranslationError } from '@aurorajs.dev/core-front';
import type { DocumentNode } from 'graphql';

export type {
  GraphQLOriginalError,
  GraphQLStructuredMessageEntry,
  GraphQLTranslationError,
} from '@aurorajs.dev/core-front';

export interface GraphQLErrorHandler {
  handleGraphQLErrors(errors: readonly GraphQLTranslationError[]): void;
  handleNetworkError(error: Error, statusCode?: number): void;
}

export interface GraphQLStatements {
  readonly relationsFields?: string;
  readonly queryPagination?: DocumentNode;
  readonly queryObjectRelations?: DocumentNode;
  readonly queryObjects?: DocumentNode;
  readonly queryObject?: DocumentNode;
  readonly mutationCreateObject?: DocumentNode;
  readonly mutationUpdateObject?: DocumentNode;
  readonly mutationDeleteObjectById?: DocumentNode;
}
