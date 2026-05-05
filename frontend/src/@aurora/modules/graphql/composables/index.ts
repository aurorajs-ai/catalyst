/**
 * @deprecated Import these composables from `@aurora` (alias root) instead.
 * This barrel exists for transitional backward compatibility — internal
 * consumers using the deep path `@aurora/modules/graphql/composables` continue
 * to resolve. New code SHALL use `import { useGraphqlList, useAggregateShell, ... } from '@aurora';`.
 */
export {
  useGraphqlCreate,
  useGraphqlDelete,
  useGraphqlDeleteById,
  useGraphqlDeleteByKeys,
  useGraphqlFind,
  useGraphqlFindById,
  useGraphqlGet,
  useGraphqlInsert,
  useGraphqlPaginate,
  useGraphqlUpdate,
} from '../../../composables/atoms/graphql';
export {
  useAggregateShell,
  useGraphqlDetail,
  useGraphqlList,
} from '../../../composables/presets';
export type {
  AggregateShell,
  GraphqlDetail,
  GraphqlList,
  UseAggregateShellConfig,
} from '../../../composables/presets';
