import { computed } from '@angular/core';
import type { DocumentNode } from 'graphql';
import { useGraphqlCreate } from '../atoms/graphql/use-graphql-create';
import { useGraphqlFindById } from '../atoms/graphql/use-graphql-find-by-id';
import { useGraphqlUpdate } from '../atoms/graphql/use-graphql-update';

interface GraphqlDetailConfig {
  readonly queryObject: DocumentNode;
  readonly objectKey: string;
  // static-graphql-documents (R1 follow-up): optional — the codegen omits
  // `mutationCreateObject` / `mutationUpdateObject` entirely from
  // `<MOD>_DETAIL_CONFIG` when the backend doesn't implement `create` /
  // `updateById` (excludedOperations). `create` / `update` below are
  // `undefined` in that case — no New/Edit UI is ever generated to reach
  // them (see `<mod>.routes.ts`'s create/updateById route gate and
  // `<mod>-list.component.ts`'s New-button gate).
  readonly mutationCreateObject?: DocumentNode;
  readonly mutationUpdateObject?: DocumentNode;
}

export function useGraphqlDetail<T>(config: GraphqlDetailConfig) {
  const findByIdComposable = useGraphqlFindById<T>(config.queryObject, config.objectKey);
  const createComposable = config.mutationCreateObject
    ? useGraphqlCreate(config.mutationCreateObject)
    : undefined;
  const updateComposable = config.mutationUpdateObject
    ? useGraphqlUpdate(config.mutationUpdateObject)
    : undefined;

  const loading = computed(
    () =>
      findByIdComposable.loading() ||
      (createComposable?.loading() ?? false) ||
      (updateComposable?.loading() ?? false),
  );

  return {
    findById: findByIdComposable.findById,
    item: findByIdComposable.item,
    create: createComposable?.create,
    // Enriched payload from last create call (includes generated UUID).
    lastPayload: createComposable?.lastPayload,
    update: updateComposable?.update,
    loading,
  };
}

export type GraphqlDetail<T> = ReturnType<typeof useGraphqlDetail<T>>;
