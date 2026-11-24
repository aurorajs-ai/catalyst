/**
 * @aurora-catalyst-generated
 * @source blueprint/fixture/custom-field-parent.module.yaml
 */
import { type ResolveFn } from '@angular/router';
import {
  buildSortOrder,
  DEFAULT_PAGE_SIZE,
  queryFindById,
  queryPaginate,
  type DataTableData,
} from '@aurora';
import { type FixtureCustomFieldParent } from '@src/src/app/aurora.types';
import { environment } from 'environments/environment';
import { map } from 'rxjs';
import { CUSTOM_FIELD_PARENT_DETAIL_CONFIG } from './custom-field-parent.detail-config';
import { CUSTOM_FIELD_PARENT_LIST_CONFIG } from './custom-field-parent.list-config';
export const customFieldParentListResolver: ResolveFn<
  DataTableData<FixtureCustomFieldParent>
> = () => {
  const { queryPagination, paginationKey } = CUSTOM_FIELD_PARENT_LIST_CONFIG;
  return queryPaginate<FixtureCustomFieldParent>(queryPagination, paginationKey, {
    query: {
      offset: 0,
      limit: DEFAULT_PAGE_SIZE,
      order: buildSortOrder([]),
    },
    constraint: { relations: { customFieldValues: true } },
  });
};

export const customFieldParentNewResolver: ResolveFn<FixtureCustomFieldParent | null | boolean> = (
  route,
) => {
  const id = route.paramMap.get('id');
  const langId = route.paramMap.get('langId');
  if (id && langId) {
    const { queryObject, objectKey } = CUSTOM_FIELD_PARENT_DETAIL_CONFIG;
    return queryFindById(queryObject, objectKey, id, {
      headers: { 'Content-Language': environment.lang.base },
      constraint: { relations: { customFieldValues: true } },
    }).pipe(map((item) => (item ?? null) as FixtureCustomFieldParent | null));
  }
  return true;
};

export const customFieldParentDetailResolver: ResolveFn<FixtureCustomFieldParent | null> = (
  route,
) => {
  const id = route.paramMap.get('id');
  if (!id) return null;
  const langId = route.paramMap.get('langId');
  const { queryObject, objectKey } = CUSTOM_FIELD_PARENT_DETAIL_CONFIG;
  return queryFindById(queryObject, objectKey, id, {
    headers: langId ? { 'Content-Language': langId } : undefined,
    constraint: { relations: { customFieldValues: true } },
  }).pipe(map((item) => (item ?? null) as FixtureCustomFieldParent | null));
};
