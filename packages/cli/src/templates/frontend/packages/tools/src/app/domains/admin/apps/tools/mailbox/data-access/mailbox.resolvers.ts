/**
 * @aurora-catalyst-generated
 * @source blueprint/tools/mailbox.module.yaml
 */
import { type ResolveFn } from '@angular/router';
import {
  buildSortOrder,
  DEFAULT_PAGE_SIZE,
  queryFindById,
  queryPaginate,
  type DataTableData,
} from '@aurora';
import { type ToolsMailbox } from '@src/src/app/aurora.types';
import { map } from 'rxjs';
import { MAILBOX_DETAIL_CONFIG } from './mailbox.detail-config';
import { MAILBOX_LIST_CONFIG } from './mailbox.list-config';
export const mailboxListResolver: ResolveFn<DataTableData<ToolsMailbox>> = () => {
  const { queryPagination, paginationKey } = MAILBOX_LIST_CONFIG;
  return queryPaginate<ToolsMailbox>(queryPagination, paginationKey, {
    query: {
      offset: 0,
      limit: DEFAULT_PAGE_SIZE,
      order: buildSortOrder([]),
    },
  });
};

export const mailboxNewResolver: ResolveFn<boolean> = () => {
  return true;
};

export const mailboxDetailResolver: ResolveFn<ToolsMailbox | null> = (route) => {
  const id = route.paramMap.get('id');
  if (!id) return null;
  const { queryObject, objectKey } = MAILBOX_DETAIL_CONFIG;
  return queryFindById(queryObject, objectKey, id).pipe(
    map((item) => (item ?? null) as ToolsMailbox | null),
  );
};
