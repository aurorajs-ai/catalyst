/**
 * @aurora-catalyst-generated
 * @source cliter/iam/tag.aurora.yaml
 */
import { type TypedDocumentNode } from '@apollo/client/core';
import {
  type IamCreateTagMutation,
  type IamCreateTagMutationVariables,
  type IamDeleteTagByIdMutation,
  type IamDeleteTagByIdMutationVariables,
  type IamFindTagByIdQuery,
  type IamFindTagByIdQueryVariables,
  type IamFindTagQuery,
  type IamFindTagQueryVariables,
  type IamGetTagsQuery,
  type IamGetTagsQueryVariables,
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

export const getQuery: TypedDocumentNode<IamGetTagsQuery, IamGetTagsQueryVariables> = gql`
  query IamGetTags($query: QueryStatementInput, $constraint: QueryStatementInput) {
    objects: iamGetTags(query: $query, constraint: $constraint) {
      id
      ...IamTagFields
    }
  }
  ${iamTagFields}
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

export const findQuery: TypedDocumentNode<IamFindTagQuery, IamFindTagQueryVariables> = gql`
  query IamFindTag($query: QueryStatementInput, $constraint: QueryStatementInput) {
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

// static-graphql-documents (R2 additionalApi follow-up): `submit-custom-field-values` (generated
// as `submitCustomFieldValuesTagMutation`) had NO caller anywhere (verified) and used a fictitious
// `IamUpdateTagByIdInput!` payload + phantom `constraint` arg. The REAL backend schema
// (`iam-tag.graphql`) already has its OWN comment acknowledging this exact CLI limitation
// ("the CLI's default `IamUpdateTagByIdInput` guess has nothing to do with this operation") and
// defines the correct signature: `iamSubmitCustomFieldValuesTag(payload:
// IamSubmitCustomFieldValuesTagInput!): Boolean!` — no `constraint`. Removed here (no frontend
// consumer exists yet); flagged as pending additionalApi work, see final report.
