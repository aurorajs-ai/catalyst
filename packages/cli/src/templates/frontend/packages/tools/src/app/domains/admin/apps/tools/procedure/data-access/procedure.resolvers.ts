/**
 * @aurora-catalyst-generated
 * @source blueprint/tools/procedure.module.yaml
 */
import { type ResolveFn } from '@angular/router';
import {
  buildSortOrder,
  DEFAULT_PAGE_SIZE,
  queryFindById,
  queryPaginate,
  type DataTableData,
} from '@aurora';
import { type ToolsProcedure } from '@src/src/app/aurora.types';
import { map } from 'rxjs';
import { PROCEDURE_DETAIL_CONFIG } from './procedure.detail-config';
import { PROCEDURE_LIST_CONFIG } from './procedure.list-config';
export const procedureListResolver: ResolveFn<DataTableData<ToolsProcedure>> = () => {
  const { queryPagination, paginationKey } = PROCEDURE_LIST_CONFIG;
  return queryPaginate<ToolsProcedure>(queryPagination, paginationKey, {
    query: {
      offset: 0,
      limit: DEFAULT_PAGE_SIZE,
      order: buildSortOrder([]),
    },
  });
};

export const procedureNewResolver: ResolveFn<boolean> = () => {
  return true;
};

export const procedureDetailResolver: ResolveFn<ToolsProcedure | null> = (route) => {
  const id = route.paramMap.get('id');
  if (!id) return null;
  const { queryObject, objectKey } = PROCEDURE_DETAIL_CONFIG;
  return queryFindById(queryObject, objectKey, id).pipe(
    map((item) => (item ?? null) as ToolsProcedure | null),
  );
};
