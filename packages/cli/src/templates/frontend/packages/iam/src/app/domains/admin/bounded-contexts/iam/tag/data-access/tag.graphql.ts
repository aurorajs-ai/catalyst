/**
 * @aurora-catalyst-generated
 * @source cliter/iam/tag.aurora.yaml
 */
import gql from 'graphql-tag';
import type { TypedDocumentNode } from '@apollo/client/core';
import type {
  IamCreateTagMutation,
  IamCreateTagMutationVariables,
  IamCreateTagsMutation,
  IamCreateTagsMutationVariables,
  IamDeleteTagByIdMutation,
  IamDeleteTagByIdMutationVariables,
  IamDeleteTagsMutation,
  IamDeleteTagsMutationVariables,
  IamFindTagByIdQuery,
  IamFindTagByIdQueryVariables,
  IamFindTagQuery,
  IamFindTagQueryVariables,
  IamGetTagsQuery,
  IamGetTagsQueryVariables,
  IamPaginateTagsQuery,
  IamPaginateTagsQueryVariables,
  IamTagFieldsFragment,
  IamUpdateTagByIdMutation,
  IamUpdateTagByIdMutationVariables,
  IamUpdateTagsMutation,
  IamUpdateTagsMutationVariables,
} from '@src/src/app/aurora.types';

export const iamTagFields: TypedDocumentNode<IamTagFieldsFragment, unknown> =
  gql`
    fragment IamTagFields on IamTag {
      rowId
      name
      createdAt
      updatedAt
    }
  `;

// default methods
export const paginationQuery: TypedDocumentNode<
  IamPaginateTagsQuery,
  IamPaginateTagsQueryVariables
> = gql`
  query IamPaginateTags(
    $query: QueryStatementInput
    $constraint: QueryStatementInput
  ) {
    pagination: iamPaginateTags(query: $query, constraint: $constraint) {
      total
      rows
      count
    }
  }
`;

export const getQuery: TypedDocumentNode<
  IamGetTagsQuery,
  IamGetTagsQueryVariables
> = gql`
  query IamGetTags(
    $query: QueryStatementInput
    $constraint: QueryStatementInput
  ) {
    objects: iamGetTags(query: $query, constraint: $constraint) {
      id
      ...IamTagFields
    }
  }
  ${iamTagFields}
`;

export const findByIdQuery: TypedDocumentNode<
  IamFindTagByIdQuery,
  IamFindTagByIdQueryVariables
> = gql`
  query IamFindTagById($id: ID, $constraint: QueryStatementInput) {
    object: iamFindTagById(id: $id, constraint: $constraint) {
      id
      ...IamTagFields
    }
  }
  ${iamTagFields}
`;

export const findQuery: TypedDocumentNode<
  IamFindTagQuery,
  IamFindTagQueryVariables
> = gql`
  query IamFindTag(
    $query: QueryStatementInput
    $constraint: QueryStatementInput
  ) {
    object: iamFindTag(query: $query, constraint: $constraint) {
      id
      ...IamTagFields
    }
  }
  ${iamTagFields}
`;

export const createMutation: TypedDocumentNode<
  IamCreateTagMutation,
  IamCreateTagMutationVariables
> = gql`
  mutation IamCreateTag($payload: IamCreateTagInput!) {
    iamCreateTag(payload: $payload) {
      ...IamTagFields
    }
  }
  ${iamTagFields}
`;

export const insertMutation: TypedDocumentNode<
  IamCreateTagsMutation,
  IamCreateTagsMutationVariables
> = gql`
  mutation IamCreateTags($payload: [IamCreateTagInput]!) {
    iamCreateTags(payload: $payload)
  }
`;

export const updateByIdMutation: TypedDocumentNode<
  IamUpdateTagByIdMutation,
  IamUpdateTagByIdMutationVariables
> = gql`
  mutation IamUpdateTagById(
    $payload: IamUpdateTagByIdInput!
    $constraint: QueryStatementInput
  ) {
    iamUpdateTagById(payload: $payload, constraint: $constraint) {
      ...IamTagFields
    }
  }
  ${iamTagFields}
`;

export const updateMutation: TypedDocumentNode<
  IamUpdateTagsMutation,
  IamUpdateTagsMutationVariables
> = gql`
  mutation IamUpdateTags(
    $payload: IamUpdateTagsInput!
    $query: QueryStatementInput
    $constraint: QueryStatementInput
  ) {
    iamUpdateTags(payload: $payload, query: $query, constraint: $constraint) {
      ...IamTagFields
    }
  }
  ${iamTagFields}
`;

export const deleteByIdMutation: TypedDocumentNode<
  IamDeleteTagByIdMutation,
  IamDeleteTagByIdMutationVariables
> = gql`
  mutation IamDeleteTagById($id: ID!, $constraint: QueryStatementInput) {
    iamDeleteTagById(id: $id, constraint: $constraint) {
      ...IamTagFields
    }
  }
  ${iamTagFields}
`;

export const deleteMutation: TypedDocumentNode<
  IamDeleteTagsMutation,
  IamDeleteTagsMutationVariables
> = gql`
  mutation IamDeleteTags(
    $query: QueryStatementInput
    $constraint: QueryStatementInput
  ) {
    iamDeleteTags(query: $query, constraint: $constraint) {
      ...IamTagFields
    }
  }
  ${iamTagFields}
`;
