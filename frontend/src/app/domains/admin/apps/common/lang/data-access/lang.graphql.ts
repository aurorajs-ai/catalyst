/**
 * @aurora-catalyst-generated
 * @source blueprint/common/lang.module.yaml
 */
import { type TypedDocumentNode } from '@apollo/client/core';
import {
  type CommonCreateLangMutation,
  type CommonCreateLangMutationVariables,
  type CommonCreateLangsMutation,
  type CommonCreateLangsMutationVariables,
  type CommonDeleteLangByIdMutation,
  type CommonDeleteLangByIdMutationVariables,
  type CommonFindLangByIdQuery,
  type CommonFindLangByIdQueryVariables,
  type CommonFindLangQuery,
  type CommonFindLangQueryVariables,
  type CommonGetLangsQuery,
  type CommonGetLangsQueryVariables,
  type CommonLangFieldsFragment,
  type CommonPaginateLangsQuery,
  type CommonPaginateLangsQueryVariables,
  type CommonUpdateLangByIdMutation,
  type CommonUpdateLangByIdMutationVariables,
} from '@src/src/app/aurora.types';
import gql from 'graphql-tag';

export const commonLangFields: TypedDocumentNode<CommonLangFieldsFragment, unknown> = gql`
  fragment CommonLangFields on CommonLang {
    rowId
    name
    image
    iso6392
    iso6393
    ietf
    externalId
    dir
    sort
    isActive
    createdAt
    updatedAt
  }
`;

// default methods
export const paginationQuery: TypedDocumentNode<
  CommonPaginateLangsQuery,
  CommonPaginateLangsQueryVariables
> = gql`
  query CommonPaginateLangs($query: QueryStatementInput, $constraint: QueryStatementInput) {
    pagination: commonPaginateLangs(query: $query, constraint: $constraint) {
      total
      rows
      count
    }
  }
`;

export const getQuery: TypedDocumentNode<CommonGetLangsQuery, CommonGetLangsQueryVariables> = gql`
  query CommonGetLangs($query: QueryStatementInput, $constraint: QueryStatementInput) {
    objects: commonGetLangs(query: $query, constraint: $constraint) {
      id
      ...CommonLangFields
    }
  }
  ${commonLangFields}
`;

export const findByIdQuery: TypedDocumentNode<
  CommonFindLangByIdQuery,
  CommonFindLangByIdQueryVariables
> = gql`
  query CommonFindLangById($id: ID, $constraint: QueryStatementInput) {
    object: commonFindLangById(id: $id, constraint: $constraint) {
      id
      ...CommonLangFields
    }
  }
  ${commonLangFields}
`;

export const findQuery: TypedDocumentNode<CommonFindLangQuery, CommonFindLangQueryVariables> = gql`
  query CommonFindLang($query: QueryStatementInput, $constraint: QueryStatementInput) {
    object: commonFindLang(query: $query, constraint: $constraint) {
      id
      ...CommonLangFields
    }
  }
  ${commonLangFields}
`;

export const createMutation: TypedDocumentNode<
  CommonCreateLangMutation,
  CommonCreateLangMutationVariables
> = gql`
  mutation CommonCreateLang($payload: CommonCreateLangInput!) {
    commonCreateLang(payload: $payload) {
      ...CommonLangFields
    }
  }
  ${commonLangFields}
`;

export const insertMutation: TypedDocumentNode<
  CommonCreateLangsMutation,
  CommonCreateLangsMutationVariables
> = gql`
  mutation CommonCreateLangs($payload: [CommonCreateLangInput]!) {
    commonCreateLangs(payload: $payload)
  }
`;

export const updateByIdMutation: TypedDocumentNode<
  CommonUpdateLangByIdMutation,
  CommonUpdateLangByIdMutationVariables
> = gql`
  mutation CommonUpdateLangById(
    $payload: CommonUpdateLangByIdInput!
    $constraint: QueryStatementInput
  ) {
    commonUpdateLangById(payload: $payload, constraint: $constraint) {
      ...CommonLangFields
    }
  }
  ${commonLangFields}
`;

export const deleteByIdMutation: TypedDocumentNode<
  CommonDeleteLangByIdMutation,
  CommonDeleteLangByIdMutationVariables
> = gql`
  mutation CommonDeleteLangById($id: ID!, $constraint: QueryStatementInput) {
    commonDeleteLangById(id: $id, constraint: $constraint) {
      ...CommonLangFields
    }
  }
  ${commonLangFields}
`;
