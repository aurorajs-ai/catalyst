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
  type ToolsFindTableViewByIdQuery,
  type ToolsFindTableViewByIdQueryVariables,
  type ToolsFindTableViewQuery,
  type ToolsFindTableViewQueryVariables,
  type ToolsGetTableViewsQuery,
  type ToolsGetTableViewsQueryVariables,
  type ToolsGetVisibleTableViewQuery,
  type ToolsGetVisibleTableViewQueryVariables,
  type ToolsPaginateTableViewsQuery,
  type ToolsPaginateTableViewsQueryVariables,
  type ToolsSaveDefaultColumnsTableViewMutation,
  type ToolsSaveDefaultColumnsTableViewMutationVariables,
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
export const paginationQuery: TypedDocumentNode<
  ToolsPaginateTableViewsQuery,
  ToolsPaginateTableViewsQueryVariables
> = gql`
  query ToolsPaginateTableViews($query: QueryStatementInput, $constraint: QueryStatementInput) {
    pagination: toolsPaginateTableViews(query: $query, constraint: $constraint) {
      total
      rows
      count
    }
  }
`;

export const getQuery: TypedDocumentNode<
  ToolsGetTableViewsQuery,
  ToolsGetTableViewsQueryVariables
> = gql`
  query ToolsGetTableViews($query: QueryStatementInput, $constraint: QueryStatementInput) {
    objects: toolsGetTableViews(query: $query, constraint: $constraint) {
      id
      ...ToolsTableViewFields
    }
  }
  ${toolsTableViewFields}
`;

export const findByIdQuery: TypedDocumentNode<
  ToolsFindTableViewByIdQuery,
  ToolsFindTableViewByIdQueryVariables
> = gql`
  query ToolsFindTableViewById($id: ID, $constraint: QueryStatementInput) {
    object: toolsFindTableViewById(id: $id, constraint: $constraint) {
      id
      ...ToolsTableViewFields
    }
  }
  ${toolsTableViewFields}
`;

export const findQuery: TypedDocumentNode<
  ToolsFindTableViewQuery,
  ToolsFindTableViewQueryVariables
> = gql`
  query ToolsFindTableView($query: QueryStatementInput, $constraint: QueryStatementInput) {
    object: toolsFindTableView(query: $query, constraint: $constraint) {
      id
      ...ToolsTableViewFields
    }
  }
  ${toolsTableViewFields}
`;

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
export const saveDefaultColumnsTableViewMutation: TypedDocumentNode<
  ToolsSaveDefaultColumnsTableViewMutation,
  ToolsSaveDefaultColumnsTableViewMutationVariables
> = gql`
  mutation ToolsSaveDefaultColumnsTableView($payload: ToolsSaveDefaultColumnsInput!) {
    toolsSaveDefaultColumnsTableView(payload: $payload) {
      id
      ...ToolsTableViewFields
    }
  }
  ${toolsTableViewFields}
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
