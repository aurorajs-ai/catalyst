export { provideApollo, provideApolloErrorTranslations } from './apollo.provider';
export {
  useGraphqlCreate,
  useGraphqlDeleteById,
  useGraphqlDetail,
  useGraphqlFind,
  useGraphqlFindById,
  useGraphqlList,
  useGraphqlPaginate,
  useGraphqlUpdate,
} from './composables';
export type { GraphqlDetail } from './composables/use-graphql-detail';
export type { GraphqlList } from './composables/use-graphql-list';
export { extractGraphqlErrorTranslations } from './graphql.functions';
export type {
  GraphQLAuthHandler,
  GraphQLErrorHandler,
  GraphQLOriginalError,
  GraphQLStatements,
  GraphQLTranslationError,
} from './graphql.types';
export { GRAPHQL_AUTH_HANDLER, GRAPHQL_ERROR_HANDLER } from './handlers/graphql.tokens';
