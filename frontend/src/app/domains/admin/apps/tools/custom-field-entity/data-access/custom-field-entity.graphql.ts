/**
 * @aurora-catalyst-generated
 * @source blueprint/tools/custom-field-entity.module.yaml
 */
import { type TypedDocumentNode } from '@apollo/client/core';
import {
  type ToolsCreateCustomFieldEntitiesMutation,
  type ToolsCreateCustomFieldEntitiesMutationVariables,
  type ToolsCreateCustomFieldEntityMutation,
  type ToolsCreateCustomFieldEntityMutationVariables,
  type ToolsCustomFieldEntityFieldsFragment,
  type ToolsDeleteCustomFieldEntitiesMutation,
  type ToolsDeleteCustomFieldEntitiesMutationVariables,
  type ToolsDeleteCustomFieldEntityByIdMutation,
  type ToolsDeleteCustomFieldEntityByIdMutationVariables,
  type ToolsFindCustomFieldEntityByIdQuery,
  type ToolsFindCustomFieldEntityByIdQueryVariables,
  type ToolsFindCustomFieldEntityQuery,
  type ToolsFindCustomFieldEntityQueryVariables,
  type ToolsGetCustomFieldEntitiesQuery,
  type ToolsGetCustomFieldEntitiesQueryVariables,
  type ToolsPaginateCustomFieldEntitiesQuery,
  type ToolsPaginateCustomFieldEntitiesQueryVariables,
  type ToolsUpdateCustomFieldEntityByIdMutation,
  type ToolsUpdateCustomFieldEntityByIdMutationVariables,
} from '@src/src/app/aurora.types';
import gql from 'graphql-tag';

export const toolsCustomFieldEntityFields: TypedDocumentNode<
  ToolsCustomFieldEntityFieldsFragment,
  unknown
> = gql`
  fragment ToolsCustomFieldEntityFields on ToolsCustomFieldEntity {
    rowId
    entityType
    label
    isActive
    createdAt
    updatedAt
  }
`;

// default methods
export const paginationQuery: TypedDocumentNode<
  ToolsPaginateCustomFieldEntitiesQuery,
  ToolsPaginateCustomFieldEntitiesQueryVariables
> = gql`
  query ToolsPaginateCustomFieldEntities(
    $query: QueryStatementInput
    $constraint: QueryStatementInput
  ) {
    pagination: toolsPaginateCustomFieldEntities(query: $query, constraint: $constraint) {
      total
      rows
      count
    }
  }
`;

export const getQuery: TypedDocumentNode<
  ToolsGetCustomFieldEntitiesQuery,
  ToolsGetCustomFieldEntitiesQueryVariables
> = gql`
  query ToolsGetCustomFieldEntities($query: QueryStatementInput, $constraint: QueryStatementInput) {
    objects: toolsGetCustomFieldEntities(query: $query, constraint: $constraint) {
      id
      ...ToolsCustomFieldEntityFields
    }
  }
  ${toolsCustomFieldEntityFields}
`;

export const findByIdQuery: TypedDocumentNode<
  ToolsFindCustomFieldEntityByIdQuery,
  ToolsFindCustomFieldEntityByIdQueryVariables
> = gql`
  query ToolsFindCustomFieldEntityById($id: ID, $constraint: QueryStatementInput) {
    object: toolsFindCustomFieldEntityById(id: $id, constraint: $constraint) {
      id
      ...ToolsCustomFieldEntityFields
    }
  }
  ${toolsCustomFieldEntityFields}
`;

export const findQuery: TypedDocumentNode<
  ToolsFindCustomFieldEntityQuery,
  ToolsFindCustomFieldEntityQueryVariables
> = gql`
  query ToolsFindCustomFieldEntity($query: QueryStatementInput, $constraint: QueryStatementInput) {
    object: toolsFindCustomFieldEntity(query: $query, constraint: $constraint) {
      id
      ...ToolsCustomFieldEntityFields
    }
  }
  ${toolsCustomFieldEntityFields}
`;

export const createMutation: TypedDocumentNode<
  ToolsCreateCustomFieldEntityMutation,
  ToolsCreateCustomFieldEntityMutationVariables
> = gql`
  mutation ToolsCreateCustomFieldEntity($payload: ToolsCreateCustomFieldEntityInput!) {
    toolsCreateCustomFieldEntity(payload: $payload) {
      ...ToolsCustomFieldEntityFields
    }
  }
  ${toolsCustomFieldEntityFields}
`;

export const insertMutation: TypedDocumentNode<
  ToolsCreateCustomFieldEntitiesMutation,
  ToolsCreateCustomFieldEntitiesMutationVariables
> = gql`
  mutation ToolsCreateCustomFieldEntities($payload: [ToolsCreateCustomFieldEntityInput]!) {
    toolsCreateCustomFieldEntities(payload: $payload)
  }
`;

export const updateByIdMutation: TypedDocumentNode<
  ToolsUpdateCustomFieldEntityByIdMutation,
  ToolsUpdateCustomFieldEntityByIdMutationVariables
> = gql`
  mutation ToolsUpdateCustomFieldEntityById(
    $payload: ToolsUpdateCustomFieldEntityByIdInput!
    $constraint: QueryStatementInput
  ) {
    toolsUpdateCustomFieldEntityById(payload: $payload, constraint: $constraint) {
      ...ToolsCustomFieldEntityFields
    }
  }
  ${toolsCustomFieldEntityFields}
`;

export const deleteByIdMutation: TypedDocumentNode<
  ToolsDeleteCustomFieldEntityByIdMutation,
  ToolsDeleteCustomFieldEntityByIdMutationVariables
> = gql`
  mutation ToolsDeleteCustomFieldEntityById($id: ID!, $constraint: QueryStatementInput) {
    toolsDeleteCustomFieldEntityById(id: $id, constraint: $constraint) {
      ...ToolsCustomFieldEntityFields
    }
  }
  ${toolsCustomFieldEntityFields}
`;

export const deleteMutation: TypedDocumentNode<
  ToolsDeleteCustomFieldEntitiesMutation,
  ToolsDeleteCustomFieldEntitiesMutationVariables
> = gql`
  mutation ToolsDeleteCustomFieldEntities(
    $query: QueryStatementInput
    $constraint: QueryStatementInput
  ) {
    toolsDeleteCustomFieldEntities(query: $query, constraint: $constraint) {
      ...ToolsCustomFieldEntityFields
    }
  }
  ${toolsCustomFieldEntityFields}
`;
