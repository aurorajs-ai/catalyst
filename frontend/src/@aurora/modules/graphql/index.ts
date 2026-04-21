export { provideApollo } from './apollo.provider';
export {
  useGraphqlCreate,
  useGraphqlDeleteById,
  useGraphqlDetail,
  useGraphqlFind,
  useGraphqlFindById,
  useGraphqlGet,
  useGraphqlList,
  useGraphqlPaginate,
  useGraphqlUpdate,
} from './composables';
export type { GraphqlDetail } from './composables/use-graphql-detail';
export type { GraphqlList } from './composables/use-graphql-list';
export {
  mutateCreate,
  mutateDeleteById,
  mutateUpdate,
  queryFind,
  queryFindById,
  queryGet,
  queryPaginate,
} from './fetchers';
export type { FetchVariables, FindByIdVariables } from './fetchers';
export { extractGraphqlErrorTranslations } from './graphql';
export type {
  GraphQLAuthHandler,
  GraphQLErrorHandler,
  GraphQLOriginalError,
  GraphQLStatements,
  GraphQLTranslationError,
} from './graphql.types';
export { GRAPHQL_AUTH_HANDLER, GRAPHQL_ERROR_HANDLER } from './handlers/graphql.tokens';
