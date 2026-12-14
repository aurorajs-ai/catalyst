/**
 * @aurora-catalyst-generated
 * @source blueprint/tools/table-view.module.yaml
 */
import { type TypedDocumentNode } from '@apollo/client/core';
import {
  type ToolsCreateOwnTableViewMutation,
  type ToolsCreateOwnTableViewMutationVariables,
  type ToolsDeleteOwnTableViewMutation,
  type ToolsDeleteOwnTableViewMutationVariables,
  type ToolsGetVisibleTableViewQuery,
  type ToolsGetVisibleTableViewQueryVariables,
  type ToolsSetActiveTableViewMutation,
  type ToolsSetActiveTableViewMutationVariables,
  type ToolsTableViewFieldsFragment,
  type ToolsUpdateOwnTableViewMutation,
  type ToolsUpdateOwnTableViewMutationVariables,
} from '@src/src/app/aurora.types';
import gql from 'graphql-tag';

export const toolsTableViewFields: TypedDocumentNode<ToolsTableViewFieldsFragment, unknown> = gql`
  fragment ToolsTableViewFields on ToolsTableView {
    rowId
    tableId
    name
    ownerAccountId
    isShared
    tenantId
    isDefault
    state
    activeViewId
    createdAt
    updatedAt
  }
`;

// default methods
// Queries additionalApis
export const getVisibleTableViewQuery: TypedDocumentNode<
  ToolsGetVisibleTableViewQuery,
  ToolsGetVisibleTableViewQueryVariables
> = gql`
  query ToolsGetVisibleTableView($tableId: GraphQLString!) {
    toolsGetVisibleTableView(tableId: $tableId) {
      id
      ...ToolsTableViewFields
    }
  }
  ${toolsTableViewFields}
`;
// Mutation additionalApis
export const createOwnTableViewMutation: TypedDocumentNode<
  ToolsCreateOwnTableViewMutation,
  ToolsCreateOwnTableViewMutationVariables
> = gql`
  mutation ToolsCreateOwnTableView($payload: ToolsCreateOwnTableViewInput!) {
    toolsCreateOwnTableView(payload: $payload) {
      id
      ...ToolsTableViewFields
    }
  }
  ${toolsTableViewFields}
`;
export const updateOwnTableViewMutation: TypedDocumentNode<
  ToolsUpdateOwnTableViewMutation,
  ToolsUpdateOwnTableViewMutationVariables
> = gql`
  mutation ToolsUpdateOwnTableView($payload: ToolsUpdateOwnTableViewInput!) {
    toolsUpdateOwnTableView(payload: $payload) {
      id
      ...ToolsTableViewFields
    }
  }
  ${toolsTableViewFields}
`;
export const deleteOwnTableViewMutation: TypedDocumentNode<
  ToolsDeleteOwnTableViewMutation,
  ToolsDeleteOwnTableViewMutationVariables
> = gql`
  mutation ToolsDeleteOwnTableView($id: ID!) {
    toolsDeleteOwnTableView(id: $id)
  }
`;

// #region customizations
// Records the account's active view of a list in its default row (add-table-views-manager, D2).
export const setActiveTableViewMutation: TypedDocumentNode<
  ToolsSetActiveTableViewMutation,
  ToolsSetActiveTableViewMutationVariables
> = gql`
  mutation ToolsSetActiveTableView($payload: ToolsSetActiveTableViewInput!) {
    toolsSetActiveTableView(payload: $payload) {
      id
      ...ToolsTableViewFields
    }
  }
  ${toolsTableViewFields}
`;
// #endregion
