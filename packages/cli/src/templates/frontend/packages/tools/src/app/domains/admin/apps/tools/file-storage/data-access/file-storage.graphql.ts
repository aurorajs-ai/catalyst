/**
 * @aurora-catalyst-generated
 * @source blueprint/tools/file-storage.module.yaml
 */
import { type TypedDocumentNode } from '@apollo/client/core';
import {
  type ToolsCreateFileStorageMutation,
  type ToolsCreateFileStorageMutationVariables,
  type ToolsDeleteFileStorageByIdMutation,
  type ToolsDeleteFileStorageByIdMutationVariables,
  type ToolsDeleteFileStoragesMutation,
  type ToolsDeleteFileStoragesMutationVariables,
  type ToolsFileStorageFieldsFragment,
  type ToolsFindFileStorageByIdQuery,
  type ToolsFindFileStorageByIdQueryVariables,
  type ToolsFindFileStorageQuery,
  type ToolsFindFileStorageQueryVariables,
  type ToolsGetFileStoragesQuery,
  type ToolsGetFileStoragesQueryVariables,
  type ToolsGetSecretTemplateFileStorageQuery,
  type ToolsGetSecretTemplateFileStorageQueryVariables,
  type ToolsPaginateFileStoragesQuery,
  type ToolsPaginateFileStoragesQueryVariables,
  type ToolsTestConnectionFileStorageMutation,
  type ToolsTestConnectionFileStorageMutationVariables,
  type ToolsTestUnsavedConnectionFileStorageMutation,
  type ToolsTestUnsavedConnectionFileStorageMutationVariables,
  type ToolsUpdateFileStorageByIdMutation,
  type ToolsUpdateFileStorageByIdMutationVariables,
} from '@src/src/app/aurora.types';
import gql from 'graphql-tag';

export const toolsFileStorageFields: TypedDocumentNode<ToolsFileStorageFieldsFragment, unknown> =
  gql`
    fragment ToolsFileStorageFields on ToolsFileStorage {
      rowId
      name
      provider
      status
      createdAt
      updatedAt
    }
  `;

// default methods
export const paginationQuery: TypedDocumentNode<
  ToolsPaginateFileStoragesQuery,
  ToolsPaginateFileStoragesQueryVariables
> = gql`
  query ToolsPaginateFileStorages($query: QueryStatementInput, $constraint: QueryStatementInput) {
    pagination: toolsPaginateFileStorages(query: $query, constraint: $constraint) {
      total
      rows
      count
    }
  }
`;

export const getQuery: TypedDocumentNode<
  ToolsGetFileStoragesQuery,
  ToolsGetFileStoragesQueryVariables
> = gql`
  query ToolsGetFileStorages($query: QueryStatementInput, $constraint: QueryStatementInput) {
    objects: toolsGetFileStorages(query: $query, constraint: $constraint) {
      id
      ...ToolsFileStorageFields
    }
  }
  ${toolsFileStorageFields}
`;

export const findByIdQuery: TypedDocumentNode<
  ToolsFindFileStorageByIdQuery,
  ToolsFindFileStorageByIdQueryVariables
> = gql`
  query ToolsFindFileStorageById($id: ID, $constraint: QueryStatementInput) {
    object: toolsFindFileStorageById(id: $id, constraint: $constraint) {
      id
      ...ToolsFileStorageFields
    }
  }
  ${toolsFileStorageFields}
`;

export const findQuery: TypedDocumentNode<
  ToolsFindFileStorageQuery,
  ToolsFindFileStorageQueryVariables
> = gql`
  query ToolsFindFileStorage($query: QueryStatementInput, $constraint: QueryStatementInput) {
    object: toolsFindFileStorage(query: $query, constraint: $constraint) {
      id
      ...ToolsFileStorageFields
    }
  }
  ${toolsFileStorageFields}
`;

export const createMutation: TypedDocumentNode<
  ToolsCreateFileStorageMutation,
  ToolsCreateFileStorageMutationVariables
> = gql`
  mutation ToolsCreateFileStorage($payload: ToolsCreateFileStorageInput!) {
    toolsCreateFileStorage(payload: $payload) {
      ...ToolsFileStorageFields
    }
  }
  ${toolsFileStorageFields}
`;

export const updateByIdMutation: TypedDocumentNode<
  ToolsUpdateFileStorageByIdMutation,
  ToolsUpdateFileStorageByIdMutationVariables
> = gql`
  mutation ToolsUpdateFileStorageById(
    $payload: ToolsUpdateFileStorageByIdInput!
    $constraint: QueryStatementInput
  ) {
    toolsUpdateFileStorageById(payload: $payload, constraint: $constraint) {
      ...ToolsFileStorageFields
    }
  }
  ${toolsFileStorageFields}
`;

export const deleteByIdMutation: TypedDocumentNode<
  ToolsDeleteFileStorageByIdMutation,
  ToolsDeleteFileStorageByIdMutationVariables
> = gql`
  mutation ToolsDeleteFileStorageById($id: ID!, $constraint: QueryStatementInput) {
    toolsDeleteFileStorageById(id: $id, constraint: $constraint) {
      ...ToolsFileStorageFields
    }
  }
  ${toolsFileStorageFields}
`;

export const deleteMutation: TypedDocumentNode<
  ToolsDeleteFileStoragesMutation,
  ToolsDeleteFileStoragesMutationVariables
> = gql`
  mutation ToolsDeleteFileStorages($query: QueryStatementInput, $constraint: QueryStatementInput) {
    toolsDeleteFileStorages(query: $query, constraint: $constraint) {
      ...ToolsFileStorageFields
    }
  }
  ${toolsFileStorageFields}
`;
// Queries additionalApis
// Arguments and selection refined by hand: the template is asked for by provider and comes back as
// one JSON string, not as a list of file storages.
export const getSecretTemplateFileStorageQuery: TypedDocumentNode<
  ToolsGetSecretTemplateFileStorageQuery,
  ToolsGetSecretTemplateFileStorageQueryVariables
> = gql`
  query ToolsGetSecretTemplateFileStorage($provider: GraphQLString!) {
    toolsGetSecretTemplateFileStorage(provider: $provider) {
      template
    }
  }
`;
// Mutation additionalApis
// Payload and selection refined by hand: a failed test is an ANSWER ({ success, errorCode }), not
// an exception. Only `payload.id` is read by the handler.
export const testConnectionFileStorageMutation: TypedDocumentNode<
  ToolsTestConnectionFileStorageMutation,
  ToolsTestConnectionFileStorageMutationVariables
> = gql`
  mutation ToolsTestConnectionFileStorage(
    $payload: ToolsTestConnectionFileStorageInput!
    $constraint: QueryStatementInput
  ) {
    toolsTestConnectionFileStorage(payload: $payload, constraint: $constraint) {
      success
      errorCode
    }
  }
`;
// Stateless: tests the secret typed in the form (provider + secret), reads and writes no row.
export const testUnsavedConnectionFileStorageMutation: TypedDocumentNode<
  ToolsTestUnsavedConnectionFileStorageMutation,
  ToolsTestUnsavedConnectionFileStorageMutationVariables
> = gql`
  mutation ToolsTestUnsavedConnectionFileStorage(
    $payload: ToolsTestUnsavedConnectionFileStorageInput!
    $constraint: QueryStatementInput
  ) {
    toolsTestUnsavedConnectionFileStorage(payload: $payload, constraint: $constraint) {
      success
      errorCode
    }
  }
`;
