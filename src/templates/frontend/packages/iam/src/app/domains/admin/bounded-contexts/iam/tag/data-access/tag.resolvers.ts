/**
 * @aurora-catalyst-generated
 * @source cliter/iam/tag.aurora.yaml
 */
import type { ResolveFn } from '@angular/router';
import {
  buildSortOrder,
  DEFAULT_PAGE_SIZE,
  type GridData,
  useGraphqlFindById,
  useGraphqlPaginate,
} from '@aurora';
import type { IamTag } from '@src/src/app/aurora.types';
import { fields, findByIdQuery, paginationQuery } from './tag.graphql';

export const tagListResolver: ResolveFn<GridData<IamTag>> = () => {
  return useGraphqlPaginate<IamTag>(
    paginationQuery,
    'pagination',
    fields,
  ).paginate({
    query: {
      offset: 0,
      limit: DEFAULT_PAGE_SIZE,
      order: buildSortOrder([]),
    },
  });
};

export const tagNewResolver: ResolveFn<boolean> = () => {
  // placeholder for pre-loading relations, enums, or other data needed to create a tag
  return true;
};

export const tagDetailResolver: ResolveFn<IamTag | null> = (route) => {
  const id = route.paramMap.get('id');
  if (!id) return null;
  return useGraphqlFindById<IamTag>(findByIdQuery, 'object', fields).findById(
    id,
  );
};
