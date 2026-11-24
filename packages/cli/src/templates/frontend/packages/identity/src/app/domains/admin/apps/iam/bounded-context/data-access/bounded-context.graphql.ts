/**
 * @aurora-catalyst-generated
 * @source blueprint/iam/bounded-context.module.yaml
 */
import { type TypedDocumentNode } from '@apollo/client/core';
import {
  type IamBoundedContextFieldsFragment,
  type IamCreateBoundedContextMutation,
  type IamCreateBoundedContextMutationVariables,
  type IamDeleteBoundedContextByIdMutation,
  type IamDeleteBoundedContextByIdMutationVariables,
  type IamFindBoundedContextByIdQuery,
  type IamFindBoundedContextByIdQueryVariables,
  type IamGetBoundedContextsQuery,
  type IamGetBoundedContextsQueryVariables,
  type IamPaginateBoundedContextsQuery,
  type IamPaginateBoundedContextsQueryVariables,
  type IamUpdateBoundedContextByIdMutation,
  type IamUpdateBoundedContextByIdMutationVariables,
} from '@src/src/app/aurora.types';
import gql from 'graphql-tag';

export const iamBoundedContextFields: TypedDocumentNode<IamBoundedContextFieldsFragment, unknown> =
  gql`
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
  query IamPaginateBoundedContexts($query: QueryStatementInput, $constraint: QueryStatementInput) {
    pagination: iamPaginateBoundedContexts(query: $query, constraint: $constraint) {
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
  query IamGetBoundedContexts($query: QueryStatementInput, $constraint: QueryStatementInput) {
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

export const deleteByIdMutation: TypedDocumentNode<
  IamDeleteBoundedContextByIdMutation,
  IamDeleteBoundedContextByIdMutationVariables
> = gql`
  mutation IamDeleteBoundedContextById($id: ID!, $constraint: QueryStatementInput) {
    iamDeleteBoundedContextById(id: $id, constraint: $constraint) {
      ...IamBoundedContextFields
    }
  }
  ${iamBoundedContextFields}
`;
