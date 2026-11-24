/**
 * @aurora-catalyst-generated
 * @source blueprint/tools/assistant-conversation.module.yaml
 */
import { type ResolveFn } from '@angular/router';
import {
  buildSortOrder,
  DEFAULT_PAGE_SIZE,
  queryFindById,
  queryPaginate,
  type DataTableData,
} from '@aurora';
import { type ToolsAssistantConversation } from '@src/src/app/aurora.types';
import { map } from 'rxjs';
import { ASSISTANT_CONVERSATION_DETAIL_CONFIG } from './assistant-conversation.detail-config';
import { ASSISTANT_CONVERSATION_LIST_CONFIG } from './assistant-conversation.list-config';
export const assistantConversationListResolver: ResolveFn<
  DataTableData<ToolsAssistantConversation>
> = () => {
  const { queryPagination, paginationKey } = ASSISTANT_CONVERSATION_LIST_CONFIG;
  return queryPaginate<ToolsAssistantConversation>(queryPagination, paginationKey, {
    query: {
      offset: 0,
      limit: DEFAULT_PAGE_SIZE,
      order: buildSortOrder([]),
    },
  });
};

export const assistantConversationNewResolver: ResolveFn<boolean> = () => {
  return true;
};

export const assistantConversationDetailResolver: ResolveFn<ToolsAssistantConversation | null> = (
  route,
) => {
  const id = route.paramMap.get('id');
  if (!id) return null;
  const { queryObject, objectKey } = ASSISTANT_CONVERSATION_DETAIL_CONFIG;
  return queryFindById(queryObject, objectKey, id).pipe(
    map((item) => (item ?? null) as ToolsAssistantConversation | null),
  );
};
