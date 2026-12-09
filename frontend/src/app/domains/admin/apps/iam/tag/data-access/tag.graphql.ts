/**
 * @aurora-catalyst-generated
 * @source blueprint/iam/tag.module.yaml
 */
import { type TypedDocumentNode } from '@apollo/client/core';
import {
  type IamCreateTagMutation,
  type IamCreateTagMutationVariables,
  type IamDeleteTagByIdMutation,
  type IamDeleteTagByIdMutationVariables,
  type IamFindTagByIdQuery,
  type IamFindTagByIdQueryVariables,
  type IamPaginateTagsQuery,
  type IamPaginateTagsQueryVariables,
  type IamTagFieldsFragment,
  type IamUpdateTagByIdMutation,
  type IamUpdateTagByIdMutationVariables,
} from '@src/src/app/aurora.types';
import gql from 'graphql-tag';

export const iamTagFields: TypedDocumentNode<IamTagFieldsFragment, unknown> = gql`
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
  query IamPaginateTags($query: QueryStatementInput, $constraint: QueryStatementInput) {
    pagination: iamPaginateTags(query: $query, constraint: $constraint) {
      total
      rows
      count
    }
  }
`;

export const findByIdQuery: TypedDocumentNode<IamFindTagByIdQuery, IamFindTagByIdQueryVariables> =
  gql`
    query IamFindTagById($id: ID, $constraint: QueryStatementInput) {
      object: iamFindTagById(id: $id, constraint: $constraint) {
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

export const updateByIdMutation: TypedDocumentNode<
  IamUpdateTagByIdMutation,
  IamUpdateTagByIdMutationVariables
> = gql`
  mutation IamUpdateTagById($payload: IamUpdateTagByIdInput!, $constraint: QueryStatementInput) {
    iamUpdateTagById(payload: $payload, constraint: $constraint) {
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
