/**
 * @aurora-catalyst-generated
 * @source blueprint/tools/key-value.module.yaml
 */
import { type TypedDocumentNode } from '@apollo/client/core';
import {
  type ToolsCreateKeyValueMutation,
  type ToolsCreateKeyValueMutationVariables,
  type ToolsCreateKeyValuesMutation,
  type ToolsCreateKeyValuesMutationVariables,
  type ToolsDeleteKeyValueByIdMutation,
  type ToolsDeleteKeyValueByIdMutationVariables,
  type ToolsDeleteKeyValuesMutation,
  type ToolsDeleteKeyValuesMutationVariables,
  type ToolsFindKeyValueByIdQuery,
  type ToolsFindKeyValueByIdQueryVariables,
  type ToolsFindKeyValueQuery,
  type ToolsFindKeyValueQueryVariables,
  type ToolsGetKeyValuesQuery,
  type ToolsGetKeyValuesQueryVariables,
  type ToolsKeyValueFieldsFragment,
  type ToolsPaginateKeyValuesQuery,
  type ToolsPaginateKeyValuesQueryVariables,
  type ToolsUpdateKeyValueByIdMutation,
  type ToolsUpdateKeyValueByIdMutationVariables,
} from '@src/src/app/aurora.types';
import gql from 'graphql-tag';

export const toolsKeyValueFields: TypedDocumentNode<ToolsKeyValueFieldsFragment, unknown> = gql`
  fragment ToolsKeyValueFields on ToolsKeyValue {
    rowId
    key
    type
    value
    isCached
    isActive
    description
    createdAt
    updatedAt
  }
`;

// default methods
export const paginationQuery: TypedDocumentNode<
  ToolsPaginateKeyValuesQuery,
  ToolsPaginateKeyValuesQueryVariables
> = gql`
  query ToolsPaginateKeyValues($query: QueryStatementInput, $constraint: QueryStatementInput) {
    pagination: toolsPaginateKeyValues(query: $query, constraint: $constraint) {
      total
      rows
      count
    }
  }
`;

export const getQuery: TypedDocumentNode<ToolsGetKeyValuesQuery, ToolsGetKeyValuesQueryVariables> =
  gql`
    query ToolsGetKeyValues($query: QueryStatementInput, $constraint: QueryStatementInput) {
      objects: toolsGetKeyValues(query: $query, constraint: $constraint) {
        id
        ...ToolsKeyValueFields
      }
    }
    ${toolsKeyValueFields}
  `;

export const findByIdQuery: TypedDocumentNode<
  ToolsFindKeyValueByIdQuery,
  ToolsFindKeyValueByIdQueryVariables
> = gql`
  query ToolsFindKeyValueById($id: ID, $constraint: QueryStatementInput) {
    object: toolsFindKeyValueById(id: $id, constraint: $constraint) {
      id
      ...ToolsKeyValueFields
    }
  }
  ${toolsKeyValueFields}
`;

export const findQuery: TypedDocumentNode<ToolsFindKeyValueQuery, ToolsFindKeyValueQueryVariables> =
  gql`
    query ToolsFindKeyValue($query: QueryStatementInput, $constraint: QueryStatementInput) {
      object: toolsFindKeyValue(query: $query, constraint: $constraint) {
        id
        ...ToolsKeyValueFields
      }
    }
    ${toolsKeyValueFields}
  `;

export const createMutation: TypedDocumentNode<
  ToolsCreateKeyValueMutation,
  ToolsCreateKeyValueMutationVariables
> = gql`
  mutation ToolsCreateKeyValue($payload: ToolsCreateKeyValueInput!) {
    toolsCreateKeyValue(payload: $payload) {
      ...ToolsKeyValueFields
    }
  }
  ${toolsKeyValueFields}
`;

export const insertMutation: TypedDocumentNode<
  ToolsCreateKeyValuesMutation,
  ToolsCreateKeyValuesMutationVariables
> = gql`
  mutation ToolsCreateKeyValues($payload: [ToolsCreateKeyValueInput]!) {
    toolsCreateKeyValues(payload: $payload)
  }
`;

export const updateByIdMutation: TypedDocumentNode<
  ToolsUpdateKeyValueByIdMutation,
  ToolsUpdateKeyValueByIdMutationVariables
> = gql`
  mutation ToolsUpdateKeyValueById(
    $payload: ToolsUpdateKeyValueByIdInput!
    $constraint: QueryStatementInput
  ) {
    toolsUpdateKeyValueById(payload: $payload, constraint: $constraint) {
      ...ToolsKeyValueFields
    }
  }
  ${toolsKeyValueFields}
`;

export const deleteByIdMutation: TypedDocumentNode<
  ToolsDeleteKeyValueByIdMutation,
  ToolsDeleteKeyValueByIdMutationVariables
> = gql`
  mutation ToolsDeleteKeyValueById($id: ID!, $constraint: QueryStatementInput) {
    toolsDeleteKeyValueById(id: $id, constraint: $constraint) {
      ...ToolsKeyValueFields
    }
  }
  ${toolsKeyValueFields}
`;

export const deleteMutation: TypedDocumentNode<
  ToolsDeleteKeyValuesMutation,
  ToolsDeleteKeyValuesMutationVariables
> = gql`
  mutation ToolsDeleteKeyValues($query: QueryStatementInput, $constraint: QueryStatementInput) {
    toolsDeleteKeyValues(query: $query, constraint: $constraint) {
      ...ToolsKeyValueFields
    }
  }
  ${toolsKeyValueFields}
`;
