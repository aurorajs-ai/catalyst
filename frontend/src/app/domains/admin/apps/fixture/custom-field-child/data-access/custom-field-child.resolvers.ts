/**
 * @aurora-catalyst-generated
 * @source blueprint/fixture/custom-field-child.module.yaml
 */
import { type ResolveFn } from '@angular/router';
import {
  buildSortOrder,
  DEFAULT_PAGE_SIZE,
  getRelationsNode,
  queryFindById,
  queryPaginate,
  type DataTableData,
} from '@aurora';
import { type FixtureCustomFieldChild } from '@src/src/app/aurora.types';
import { map } from 'rxjs';
import { getCustomFieldChildStandaloneColumns } from '../custom-field-child.columns';
import { CUSTOM_FIELD_CHILD_DETAIL_CONFIG } from './custom-field-child.detail-config';
import { CUSTOM_FIELD_CHILD_LIST_CONFIG } from './custom-field-child.list-config';
export const customFieldChildListResolver: ResolveFn<
  DataTableData<FixtureCustomFieldChild>
> = () => {
  const { queryPagination, paginationKey } = CUSTOM_FIELD_CHILD_LIST_CONFIG;
  const relations = getRelationsNode(getCustomFieldChildStandaloneColumns());
  return queryPaginate<FixtureCustomFieldChild>(queryPagination, paginationKey, {
    query: {
      offset: 0,
      limit: DEFAULT_PAGE_SIZE,
      order: buildSortOrder([]),
      relations,
    },
    constraint: { relations: { customFieldValues: true } },
  });
};

export const customFieldChildNewResolver: ResolveFn<boolean> = () => {
  return true;
};

export const customFieldChildDetailResolver: ResolveFn<FixtureCustomFieldChild | null> = (
  route,
) => {
  const id = route.paramMap.get('id');
  if (!id) return null;
  const { queryObject, objectKey } = CUSTOM_FIELD_CHILD_DETAIL_CONFIG;
  return queryFindById(queryObject, objectKey, id, {
    constraint: { relations: { customFieldValues: true } },
  }).pipe(map((item) => (item ?? null) as FixtureCustomFieldChild | null));
};
