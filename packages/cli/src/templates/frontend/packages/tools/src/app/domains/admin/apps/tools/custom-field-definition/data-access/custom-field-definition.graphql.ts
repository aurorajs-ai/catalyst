/**
 * @aurora-catalyst-generated
 * @source blueprint/tools/custom-field-definition.module.yaml
 */
import { type TypedDocumentNode } from '@apollo/client/core';
import {
  type ToolsCreateCustomFieldDefinitionMutation,
  type ToolsCreateCustomFieldDefinitionMutationVariables,
  type ToolsCreateCustomFieldDefinitionsMutation,
  type ToolsCreateCustomFieldDefinitionsMutationVariables,
  type ToolsCustomFieldDefinitionFieldsFragment,
  type ToolsDeleteCustomFieldDefinitionByIdMutation,
  type ToolsDeleteCustomFieldDefinitionByIdMutationVariables,
  type ToolsDeleteCustomFieldDefinitionsMutation,
  type ToolsDeleteCustomFieldDefinitionsMutationVariables,
  type ToolsFindCustomFieldDefinitionByIdQuery,
  type ToolsFindCustomFieldDefinitionByIdQueryVariables,
  type ToolsFindCustomFieldDefinitionQuery,
  type ToolsFindCustomFieldDefinitionQueryVariables,
  type ToolsGetCustomFieldDefinitionsQuery,
  type ToolsGetCustomFieldDefinitionsQueryVariables,
  type ToolsPaginateCustomFieldDefinitionsQuery,
  type ToolsPaginateCustomFieldDefinitionsQueryVariables,
  type ToolsUpdateCustomFieldDefinitionByIdMutation,
  type ToolsUpdateCustomFieldDefinitionByIdMutationVariables,
} from '@src/src/app/aurora.types';
import gql from 'graphql-tag';

export const toolsCustomFieldDefinitionFields: TypedDocumentNode<
  ToolsCustomFieldDefinitionFieldsFragment,
  unknown
> = gql`
  fragment ToolsCustomFieldDefinitionFields on ToolsCustomFieldDefinition {
    rowId
    key
    groupId
    group {
      id
      rowId
      code
      labelI18n
      sort
      icon
      isTab
      headerClasses
      entityTypes
      translatedLocales
    }
    labelI18n
    type
    scale
    required
    searchable
    filterable
    sort
    classes
    createdAt
    updatedAt
    translatedLocales
  }
`;

// default methods
export const paginationQuery: TypedDocumentNode<
  ToolsPaginateCustomFieldDefinitionsQuery,
  ToolsPaginateCustomFieldDefinitionsQueryVariables
> = gql`
  query ToolsPaginateCustomFieldDefinitions(
    $query: QueryStatementInput
    $constraint: QueryStatementInput
  ) {
    pagination: toolsPaginateCustomFieldDefinitions(query: $query, constraint: $constraint) {
      total
      rows
      count
    }
  }
`;

export const getQuery: TypedDocumentNode<
  ToolsGetCustomFieldDefinitionsQuery,
  ToolsGetCustomFieldDefinitionsQueryVariables
> = gql`
  query ToolsGetCustomFieldDefinitions(
    $query: QueryStatementInput
    $constraint: QueryStatementInput
  ) {
    objects: toolsGetCustomFieldDefinitions(query: $query, constraint: $constraint) {
      id
      ...ToolsCustomFieldDefinitionFields
    }
  }
  ${toolsCustomFieldDefinitionFields}
`;

export const findByIdQuery: TypedDocumentNode<
  ToolsFindCustomFieldDefinitionByIdQuery,
  ToolsFindCustomFieldDefinitionByIdQueryVariables
> = gql`
  query ToolsFindCustomFieldDefinitionById($id: ID, $constraint: QueryStatementInput) {
    object: toolsFindCustomFieldDefinitionById(id: $id, constraint: $constraint) {
      id
      ...ToolsCustomFieldDefinitionFields
    }
  }
  ${toolsCustomFieldDefinitionFields}
`;

export const findQuery: TypedDocumentNode<
  ToolsFindCustomFieldDefinitionQuery,
  ToolsFindCustomFieldDefinitionQueryVariables
> = gql`
  query ToolsFindCustomFieldDefinition(
    $query: QueryStatementInput
    $constraint: QueryStatementInput
  ) {
    object: toolsFindCustomFieldDefinition(query: $query, constraint: $constraint) {
      id
      ...ToolsCustomFieldDefinitionFields
    }
  }
  ${toolsCustomFieldDefinitionFields}
`;

export const createMutation: TypedDocumentNode<
  ToolsCreateCustomFieldDefinitionMutation,
  ToolsCreateCustomFieldDefinitionMutationVariables
> = gql`
  mutation ToolsCreateCustomFieldDefinition($payload: ToolsCreateCustomFieldDefinitionInput!) {
    toolsCreateCustomFieldDefinition(payload: $payload) {
      ...ToolsCustomFieldDefinitionFields
    }
  }
  ${toolsCustomFieldDefinitionFields}
`;

export const insertMutation: TypedDocumentNode<
  ToolsCreateCustomFieldDefinitionsMutation,
  ToolsCreateCustomFieldDefinitionsMutationVariables
> = gql`
  mutation ToolsCreateCustomFieldDefinitions($payload: [ToolsCreateCustomFieldDefinitionInput]!) {
    toolsCreateCustomFieldDefinitions(payload: $payload)
  }
`;

export const updateByIdMutation: TypedDocumentNode<
  ToolsUpdateCustomFieldDefinitionByIdMutation,
  ToolsUpdateCustomFieldDefinitionByIdMutationVariables
> = gql`
  mutation ToolsUpdateCustomFieldDefinitionById(
    $payload: ToolsUpdateCustomFieldDefinitionByIdInput!
    $constraint: QueryStatementInput
  ) {
    toolsUpdateCustomFieldDefinitionById(payload: $payload, constraint: $constraint) {
      ...ToolsCustomFieldDefinitionFields
    }
  }
  ${toolsCustomFieldDefinitionFields}
`;

export const deleteByIdMutation: TypedDocumentNode<
  ToolsDeleteCustomFieldDefinitionByIdMutation,
  ToolsDeleteCustomFieldDefinitionByIdMutationVariables
> = gql`
  mutation ToolsDeleteCustomFieldDefinitionById($id: ID!, $constraint: QueryStatementInput) {
    toolsDeleteCustomFieldDefinitionById(id: $id, constraint: $constraint) {
      ...ToolsCustomFieldDefinitionFields
    }
  }
  ${toolsCustomFieldDefinitionFields}
`;

export const deleteMutation: TypedDocumentNode<
  ToolsDeleteCustomFieldDefinitionsMutation,
  ToolsDeleteCustomFieldDefinitionsMutationVariables
> = gql`
  mutation ToolsDeleteCustomFieldDefinitions(
    $query: QueryStatementInput
    $constraint: QueryStatementInput
  ) {
    toolsDeleteCustomFieldDefinitions(query: $query, constraint: $constraint) {
      ...ToolsCustomFieldDefinitionFields
    }
  }
  ${toolsCustomFieldDefinitionFields}
`;
