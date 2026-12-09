/**
 * @aurora-catalyst-generated
 * @source blueprint/tools/custom-field-group.module.yaml
 */
import { type TypedDocumentNode } from '@apollo/client/core';
import {
  type ToolsCreateCustomFieldGroupMutation,
  type ToolsCreateCustomFieldGroupMutationVariables,
  type ToolsCreateCustomFieldGroupsMutation,
  type ToolsCreateCustomFieldGroupsMutationVariables,
  type ToolsCustomFieldGroupFieldsFragment,
  type ToolsDeleteCustomFieldGroupByIdMutation,
  type ToolsDeleteCustomFieldGroupByIdMutationVariables,
  type ToolsDeleteCustomFieldGroupsMutation,
  type ToolsDeleteCustomFieldGroupsMutationVariables,
  type ToolsFindCustomFieldGroupByIdQuery,
  type ToolsFindCustomFieldGroupByIdQueryVariables,
  type ToolsFindCustomFieldGroupQuery,
  type ToolsFindCustomFieldGroupQueryVariables,
  type ToolsGetCustomFieldGroupsQuery,
  type ToolsGetCustomFieldGroupsQueryVariables,
  type ToolsPaginateCustomFieldGroupsQuery,
  type ToolsPaginateCustomFieldGroupsQueryVariables,
  type ToolsUpdateCustomFieldGroupByIdMutation,
  type ToolsUpdateCustomFieldGroupByIdMutationVariables,
} from '@src/src/app/aurora.types';
import gql from 'graphql-tag';

export const toolsCustomFieldGroupFields: TypedDocumentNode<
  ToolsCustomFieldGroupFieldsFragment,
  unknown
> = gql`
  fragment ToolsCustomFieldGroupFields on ToolsCustomFieldGroup {
    rowId
    code
    labelI18n
    sort
    icon
    isTab
    headerClasses
    entityTypes
    createdAt
    updatedAt
    translatedLocales
  }
`;

// default methods
export const paginationQuery: TypedDocumentNode<
  ToolsPaginateCustomFieldGroupsQuery,
  ToolsPaginateCustomFieldGroupsQueryVariables
> = gql`
  query ToolsPaginateCustomFieldGroups(
    $query: QueryStatementInput
    $constraint: QueryStatementInput
  ) {
    pagination: toolsPaginateCustomFieldGroups(query: $query, constraint: $constraint) {
      total
      rows
      count
    }
  }
`;

export const getQuery: TypedDocumentNode<
  ToolsGetCustomFieldGroupsQuery,
  ToolsGetCustomFieldGroupsQueryVariables
> = gql`
  query ToolsGetCustomFieldGroups($query: QueryStatementInput, $constraint: QueryStatementInput) {
    objects: toolsGetCustomFieldGroups(query: $query, constraint: $constraint) {
      id
      ...ToolsCustomFieldGroupFields
    }
  }
  ${toolsCustomFieldGroupFields}
`;

export const findByIdQuery: TypedDocumentNode<
  ToolsFindCustomFieldGroupByIdQuery,
  ToolsFindCustomFieldGroupByIdQueryVariables
> = gql`
  query ToolsFindCustomFieldGroupById($id: ID, $constraint: QueryStatementInput) {
    object: toolsFindCustomFieldGroupById(id: $id, constraint: $constraint) {
      id
      ...ToolsCustomFieldGroupFields
    }
  }
  ${toolsCustomFieldGroupFields}
`;

export const findQuery: TypedDocumentNode<
  ToolsFindCustomFieldGroupQuery,
  ToolsFindCustomFieldGroupQueryVariables
> = gql`
  query ToolsFindCustomFieldGroup($query: QueryStatementInput, $constraint: QueryStatementInput) {
    object: toolsFindCustomFieldGroup(query: $query, constraint: $constraint) {
      id
      ...ToolsCustomFieldGroupFields
    }
  }
  ${toolsCustomFieldGroupFields}
`;

export const createMutation: TypedDocumentNode<
  ToolsCreateCustomFieldGroupMutation,
  ToolsCreateCustomFieldGroupMutationVariables
> = gql`
  mutation ToolsCreateCustomFieldGroup($payload: ToolsCreateCustomFieldGroupInput!) {
    toolsCreateCustomFieldGroup(payload: $payload) {
      ...ToolsCustomFieldGroupFields
    }
  }
  ${toolsCustomFieldGroupFields}
`;

export const insertMutation: TypedDocumentNode<
  ToolsCreateCustomFieldGroupsMutation,
  ToolsCreateCustomFieldGroupsMutationVariables
> = gql`
  mutation ToolsCreateCustomFieldGroups($payload: [ToolsCreateCustomFieldGroupInput]!) {
    toolsCreateCustomFieldGroups(payload: $payload)
  }
`;

export const updateByIdMutation: TypedDocumentNode<
  ToolsUpdateCustomFieldGroupByIdMutation,
  ToolsUpdateCustomFieldGroupByIdMutationVariables
> = gql`
  mutation ToolsUpdateCustomFieldGroupById(
    $payload: ToolsUpdateCustomFieldGroupByIdInput!
    $constraint: QueryStatementInput
  ) {
    toolsUpdateCustomFieldGroupById(payload: $payload, constraint: $constraint) {
      ...ToolsCustomFieldGroupFields
    }
  }
  ${toolsCustomFieldGroupFields}
`;

export const deleteByIdMutation: TypedDocumentNode<
  ToolsDeleteCustomFieldGroupByIdMutation,
  ToolsDeleteCustomFieldGroupByIdMutationVariables
> = gql`
  mutation ToolsDeleteCustomFieldGroupById($id: ID!, $constraint: QueryStatementInput) {
    toolsDeleteCustomFieldGroupById(id: $id, constraint: $constraint) {
      ...ToolsCustomFieldGroupFields
    }
  }
  ${toolsCustomFieldGroupFields}
`;

export const deleteMutation: TypedDocumentNode<
  ToolsDeleteCustomFieldGroupsMutation,
  ToolsDeleteCustomFieldGroupsMutationVariables
> = gql`
  mutation ToolsDeleteCustomFieldGroups(
    $query: QueryStatementInput
    $constraint: QueryStatementInput
  ) {
    toolsDeleteCustomFieldGroups(query: $query, constraint: $constraint) {
      ...ToolsCustomFieldGroupFields
    }
  }
  ${toolsCustomFieldGroupFields}
`;
