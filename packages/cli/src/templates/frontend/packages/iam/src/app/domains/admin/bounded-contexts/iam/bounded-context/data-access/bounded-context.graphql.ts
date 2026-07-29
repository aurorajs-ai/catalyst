/**
 * @aurora-catalyst-generated
 * @source cliter/iam/bounded-context.aurora.yaml
 */
import gql from 'graphql-tag';
import type { TypedDocumentNode } from '@apollo/client/core';
import type {
  IamBoundedContextFieldsFragment,
  IamCreateBoundedContextMutation,
  IamCreateBoundedContextMutationVariables,
  IamCreateBoundedContextsMutation,
  IamCreateBoundedContextsMutationVariables,
  IamDeleteBoundedContextByIdMutation,
  IamDeleteBoundedContextByIdMutationVariables,
  IamDeleteBoundedContextsMutation,
  IamDeleteBoundedContextsMutationVariables,
  IamFindBoundedContextByIdQuery,
  IamFindBoundedContextByIdQueryVariables,
  IamFindBoundedContextQuery,
  IamFindBoundedContextQueryVariables,
  IamGetBoundedContextsQuery,
  IamGetBoundedContextsQueryVariables,
  IamPaginateBoundedContextsQuery,
  IamPaginateBoundedContextsQueryVariables,
  IamUpdateBoundedContextByIdMutation,
  IamUpdateBoundedContextByIdMutationVariables,
  IamUpdateBoundedContextsMutation,
  IamUpdateBoundedContextsMutationVariables,
} from '@src/src/app/aurora.types';

export const iamBoundedContextFields: TypedDocumentNode<
  IamBoundedContextFieldsFragment,
  unknown
> = gql`
  fragment IamBoundedContextFields on IamBoundedContext {
    rowId
    name
    root
    sort
    isActive
    createdAt
    updatedAt
  }
`;

// default methods
export const paginationQuery: TypedDocumentNode<
  IamPaginateBoundedContextsQuery,
  IamPaginateBoundedContextsQueryVariables
> = gql`
  query IamPaginateBoundedContexts(
    $query: QueryStatementInput
    $constraint: QueryStatementInput
  ) {
    pagination: iamPaginateBoundedContexts(
      query: $query
      constraint: $constraint
    ) {
      total
      rows
      count
    }
  }
`;

export const getQuery: TypedDocumentNode<
  IamGetBoundedContextsQuery,
  IamGetBoundedContextsQueryVariables
> = gql`
  query IamGetBoundedContexts(
    $query: QueryStatementInput
    $constraint: QueryStatementInput
  ) {
    objects: iamGetBoundedContexts(query: $query, constraint: $constraint) {
      id
      ...IamBoundedContextFields
    }
  }
  ${iamBoundedContextFields}
`;

export const findByIdQuery: TypedDocumentNode<
  IamFindBoundedContextByIdQuery,
  IamFindBoundedContextByIdQueryVariables
> = gql`
  query IamFindBoundedContextById($id: ID, $constraint: QueryStatementInput) {
    object: iamFindBoundedContextById(id: $id, constraint: $constraint) {
      id
      ...IamBoundedContextFields
    }
  }
  ${iamBoundedContextFields}
`;

export const findQuery: TypedDocumentNode<
  IamFindBoundedContextQuery,
  IamFindBoundedContextQueryVariables
> = gql`
  query IamFindBoundedContext(
    $query: QueryStatementInput
    $constraint: QueryStatementInput
  ) {
    object: iamFindBoundedContext(query: $query, constraint: $constraint) {
      id
      ...IamBoundedContextFields
    }
  }
  ${iamBoundedContextFields}
`;

export const createMutation: TypedDocumentNode<
  IamCreateBoundedContextMutation,
  IamCreateBoundedContextMutationVariables
> = gql`
  mutation IamCreateBoundedContext($payload: IamCreateBoundedContextInput!) {
    iamCreateBoundedContext(payload: $payload) {
      ...IamBoundedContextFields
    }
  }
  ${iamBoundedContextFields}
`;

export const insertMutation: TypedDocumentNode<
  IamCreateBoundedContextsMutation,
  IamCreateBoundedContextsMutationVariables
> = gql`
  mutation IamCreateBoundedContexts($payload: [IamCreateBoundedContextInput]!) {
    iamCreateBoundedContexts(payload: $payload)
  }
`;

export const updateByIdMutation: TypedDocumentNode<
  IamUpdateBoundedContextByIdMutation,
  IamUpdateBoundedContextByIdMutationVariables
> = gql`
  mutation IamUpdateBoundedContextById(
    $payload: IamUpdateBoundedContextByIdInput!
    $constraint: QueryStatementInput
  ) {
    iamUpdateBoundedContextById(payload: $payload, constraint: $constraint) {
      ...IamBoundedContextFields
    }
  }
  ${iamBoundedContextFields}
`;

export const updateMutation: TypedDocumentNode<
  IamUpdateBoundedContextsMutation,
  IamUpdateBoundedContextsMutationVariables
> = gql`
  mutation IamUpdateBoundedContexts(
    $payload: IamUpdateBoundedContextsInput!
    $query: QueryStatementInput
    $constraint: QueryStatementInput
  ) {
    iamUpdateBoundedContexts(
      payload: $payload
      query: $query
      constraint: $constraint
    ) {
      ...IamBoundedContextFields
    }
  }
  ${iamBoundedContextFields}
`;

export const deleteByIdMutation: TypedDocumentNode<
  IamDeleteBoundedContextByIdMutation,
  IamDeleteBoundedContextByIdMutationVariables
> = gql`
  mutation IamDeleteBoundedContextById(
    $id: ID!
    $constraint: QueryStatementInput
  ) {
    iamDeleteBoundedContextById(id: $id, constraint: $constraint) {
      ...IamBoundedContextFields
    }
  }
  ${iamBoundedContextFields}
`;

export const deleteMutation: TypedDocumentNode<
  IamDeleteBoundedContextsMutation,
  IamDeleteBoundedContextsMutationVariables
> = gql`
  mutation IamDeleteBoundedContexts(
    $query: QueryStatementInput
    $constraint: QueryStatementInput
  ) {
    iamDeleteBoundedContexts(query: $query, constraint: $constraint) {
      ...IamBoundedContextFields
    }
  }
  ${iamBoundedContextFields}
`;
