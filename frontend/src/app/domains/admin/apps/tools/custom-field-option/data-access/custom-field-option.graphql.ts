/**
 * @aurora-catalyst-generated
 * @source cliter/tools/custom-field-option.aurora.yaml
 */
import { type TypedDocumentNode } from '@apollo/client/core';
import {
  type ToolsCreateCustomFieldOptionMutation,
  type ToolsCreateCustomFieldOptionMutationVariables,
  type ToolsCreateCustomFieldOptionsMutation,
  type ToolsCreateCustomFieldOptionsMutationVariables,
  type ToolsCustomFieldOptionFieldsFragment,
  type ToolsDeleteCustomFieldOptionByIdMutation,
  type ToolsDeleteCustomFieldOptionByIdMutationVariables,
  type ToolsDeleteCustomFieldOptionsMutation,
  type ToolsDeleteCustomFieldOptionsMutationVariables,
  type ToolsFindCustomFieldOptionByIdQuery,
  type ToolsFindCustomFieldOptionByIdQueryVariables,
  type ToolsFindCustomFieldOptionQuery,
  type ToolsFindCustomFieldOptionQueryVariables,
  type ToolsGetCustomFieldOptionsQuery,
  type ToolsGetCustomFieldOptionsQueryVariables,
  type ToolsPaginateCustomFieldOptionsQuery,
  type ToolsPaginateCustomFieldOptionsQueryVariables,
  type ToolsUpdateCustomFieldOptionByIdMutation,
  type ToolsUpdateCustomFieldOptionByIdMutationVariables,
} from '@src/src/app/aurora.types';
import gql from 'graphql-tag';

export const toolsCustomFieldOptionFields: TypedDocumentNode<
  ToolsCustomFieldOptionFieldsFragment,
  unknown
> = gql`
  fragment ToolsCustomFieldOptionFields on ToolsCustomFieldOption {
    rowId
    definitionId
    definition {
      id
      rowId
      key
      labelI18n
      type
      scale
      required
      searchable
      filterable
      translatedLocales
    }
    code
    labelI18N
    searchText
    translatedLocales
    createdAt
    updatedAt
  }
`;

// default methods
export const paginationQuery: TypedDocumentNode<
  ToolsPaginateCustomFieldOptionsQuery,
  ToolsPaginateCustomFieldOptionsQueryVariables
> = gql`
  query ToolsPaginateCustomFieldOptions(
    $query: QueryStatementInput
    $constraint: QueryStatementInput
  ) {
    pagination: toolsPaginateCustomFieldOptions(query: $query, constraint: $constraint) {
      total
      rows
      count
    }
  }
`;

export const getQuery: TypedDocumentNode<
  ToolsGetCustomFieldOptionsQuery,
  ToolsGetCustomFieldOptionsQueryVariables
> = gql`
  query ToolsGetCustomFieldOptions($query: QueryStatementInput, $constraint: QueryStatementInput) {
    objects: toolsGetCustomFieldOptions(query: $query, constraint: $constraint) {
      id
      ...ToolsCustomFieldOptionFields
    }
  }
  ${toolsCustomFieldOptionFields}
`;

export const findByIdQuery: TypedDocumentNode<
  ToolsFindCustomFieldOptionByIdQuery,
  ToolsFindCustomFieldOptionByIdQueryVariables
> = gql`
  query ToolsFindCustomFieldOptionById($id: ID, $constraint: QueryStatementInput) {
    object: toolsFindCustomFieldOptionById(id: $id, constraint: $constraint) {
      id
      ...ToolsCustomFieldOptionFields
    }
  }
  ${toolsCustomFieldOptionFields}
`;

export const findQuery: TypedDocumentNode<
  ToolsFindCustomFieldOptionQuery,
  ToolsFindCustomFieldOptionQueryVariables
> = gql`
  query ToolsFindCustomFieldOption($query: QueryStatementInput, $constraint: QueryStatementInput) {
    object: toolsFindCustomFieldOption(query: $query, constraint: $constraint) {
      id
      ...ToolsCustomFieldOptionFields
    }
  }
  ${toolsCustomFieldOptionFields}
`;

export const createMutation: TypedDocumentNode<
  ToolsCreateCustomFieldOptionMutation,
  ToolsCreateCustomFieldOptionMutationVariables
> = gql`
  mutation ToolsCreateCustomFieldOption($payload: ToolsCreateCustomFieldOptionInput!) {
    toolsCreateCustomFieldOption(payload: $payload) {
      ...ToolsCustomFieldOptionFields
    }
  }
  ${toolsCustomFieldOptionFields}
`;

export const insertMutation: TypedDocumentNode<
  ToolsCreateCustomFieldOptionsMutation,
  ToolsCreateCustomFieldOptionsMutationVariables
> = gql`
  mutation ToolsCreateCustomFieldOptions($payload: [ToolsCreateCustomFieldOptionInput]!) {
    toolsCreateCustomFieldOptions(payload: $payload)
  }
`;

export const updateByIdMutation: TypedDocumentNode<
  ToolsUpdateCustomFieldOptionByIdMutation,
  ToolsUpdateCustomFieldOptionByIdMutationVariables
> = gql`
  mutation ToolsUpdateCustomFieldOptionById(
    $payload: ToolsUpdateCustomFieldOptionByIdInput!
    $constraint: QueryStatementInput
  ) {
    toolsUpdateCustomFieldOptionById(payload: $payload, constraint: $constraint) {
      ...ToolsCustomFieldOptionFields
    }
  }
  ${toolsCustomFieldOptionFields}
`;

export const deleteByIdMutation: TypedDocumentNode<
  ToolsDeleteCustomFieldOptionByIdMutation,
  ToolsDeleteCustomFieldOptionByIdMutationVariables
> = gql`
  mutation ToolsDeleteCustomFieldOptionById($id: ID!, $constraint: QueryStatementInput) {
    toolsDeleteCustomFieldOptionById(id: $id, constraint: $constraint) {
      ...ToolsCustomFieldOptionFields
    }
  }
  ${toolsCustomFieldOptionFields}
`;

export const deleteMutation: TypedDocumentNode<
  ToolsDeleteCustomFieldOptionsMutation,
  ToolsDeleteCustomFieldOptionsMutationVariables
> = gql`
  mutation ToolsDeleteCustomFieldOptions(
    $query: QueryStatementInput
    $constraint: QueryStatementInput
  ) {
    toolsDeleteCustomFieldOptions(query: $query, constraint: $constraint) {
      ...ToolsCustomFieldOptionFields
    }
  }
  ${toolsCustomFieldOptionFields}
`;
