export { provideApollo } from './apollo.provider';
// static-graphql-documents: the runtime field-composition helper this barrel
// used to re-export is gone — every document emitted by the codegen carries
// its selection as a real GraphQL fragment spread + interpolated definition,
// analyzable at build time. See `fetchers/*` — the query fetchers no longer
// accept a dynamic selection argument.
export {
  mutateCreate,
  mutateDelete,
  mutateDeleteById,
  mutateDeleteByKeys,
  mutateInsert,
  mutateUpdate,
  queryFind,
  queryFindById,
  queryGet,
  queryPaginate,
} from './fetchers';
export type { FetchVariables, FindByIdVariables } from './fetchers';
export {
  extractGraphqlErrorTranslations,
  getOAuthErrorCode,
  isGraphqlErrorWithCode,
} from './graphql';
export type {
  GraphQLAuthHandler,
  GraphQLErrorHandler,
  GraphQLOriginalError,
  GraphQLStatements,
  GraphQLTranslationError,
} from './graphql.types';
export { GRAPHQL_AUTH_HANDLER, GRAPHQL_ERROR_HANDLER } from './handlers/graphql.tokens';
