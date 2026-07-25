/**
 * @aurora-catalyst-generated
 * @source cliter/gap-finder/ai-price.aurora.yaml
 */
import { type TypedDocumentNode } from '@apollo/client/core';
import {
  type GapFinderAiPriceFieldsFragment,
  type GapFinderCreateAiPriceMutation,
  type GapFinderCreateAiPriceMutationVariables,
  type GapFinderCreateAiPricesMutation,
  type GapFinderCreateAiPricesMutationVariables,
  type GapFinderDeleteAiPriceByIdMutation,
  type GapFinderDeleteAiPriceByIdMutationVariables,
  type GapFinderDeleteAiPricesMutation,
  type GapFinderDeleteAiPricesMutationVariables,
  type GapFinderFindAiPriceByIdQuery,
  type GapFinderFindAiPriceByIdQueryVariables,
  type GapFinderFindAiPriceQuery,
  type GapFinderFindAiPriceQueryVariables,
  type GapFinderGetAiPricesQuery,
  type GapFinderGetAiPricesQueryVariables,
  type GapFinderPaginateAiPricesQuery,
  type GapFinderPaginateAiPricesQueryVariables,
  type GapFinderUpdateAiPriceByIdMutation,
  type GapFinderUpdateAiPriceByIdMutationVariables,
  type GapFinderUpdateAiPricesMutation,
  type GapFinderUpdateAiPricesMutationVariables,
} from '@src/src/app/aurora.types';
import gql from 'graphql-tag';

export const gapFinderAiPriceFields: TypedDocumentNode<GapFinderAiPriceFieldsFragment, unknown> =
  gql`
    fragment GapFinderAiPriceFields on GapFinderAiPrice {
      rowId
      provider
      model
      inputPerMtok
      outputPerMtok
      cachedPerMtok
      validFrom
      createdAt
      updatedAt
    }
  `;

// default methods
export const paginationQuery: TypedDocumentNode<
  GapFinderPaginateAiPricesQuery,
  GapFinderPaginateAiPricesQueryVariables
> = gql`
  query GapFinderPaginateAiPrices($query: QueryStatementInput, $constraint: QueryStatementInput) {
    pagination: gapFinderPaginateAiPrices(query: $query, constraint: $constraint) {
      total
      rows
      count
    }
  }
`;

export const getQuery: TypedDocumentNode<
  GapFinderGetAiPricesQuery,
  GapFinderGetAiPricesQueryVariables
> = gql`
  query GapFinderGetAiPrices($query: QueryStatementInput, $constraint: QueryStatementInput) {
    objects: gapFinderGetAiPrices(query: $query, constraint: $constraint) {
      id
      ...GapFinderAiPriceFields
    }
  }
  ${gapFinderAiPriceFields}
`;

export const findByIdQuery: TypedDocumentNode<
  GapFinderFindAiPriceByIdQuery,
  GapFinderFindAiPriceByIdQueryVariables
> = gql`
  query GapFinderFindAiPriceById($id: ID, $constraint: QueryStatementInput) {
    object: gapFinderFindAiPriceById(id: $id, constraint: $constraint) {
      id
      ...GapFinderAiPriceFields
    }
  }
  ${gapFinderAiPriceFields}
`;

export const findQuery: TypedDocumentNode<
  GapFinderFindAiPriceQuery,
  GapFinderFindAiPriceQueryVariables
> = gql`
  query GapFinderFindAiPrice($query: QueryStatementInput, $constraint: QueryStatementInput) {
    object: gapFinderFindAiPrice(query: $query, constraint: $constraint) {
      id
      ...GapFinderAiPriceFields
    }
  }
  ${gapFinderAiPriceFields}
`;

export const createMutation: TypedDocumentNode<
  GapFinderCreateAiPriceMutation,
  GapFinderCreateAiPriceMutationVariables
> = gql`
  mutation GapFinderCreateAiPrice($payload: GapFinderCreateAiPriceInput!) {
    gapFinderCreateAiPrice(payload: $payload) {
      ...GapFinderAiPriceFields
    }
  }
  ${gapFinderAiPriceFields}
`;

export const insertMutation: TypedDocumentNode<
  GapFinderCreateAiPricesMutation,
  GapFinderCreateAiPricesMutationVariables
> = gql`
  mutation GapFinderCreateAiPrices($payload: [GapFinderCreateAiPriceInput]!) {
    gapFinderCreateAiPrices(payload: $payload)
  }
`;

export const updateByIdMutation: TypedDocumentNode<
  GapFinderUpdateAiPriceByIdMutation,
  GapFinderUpdateAiPriceByIdMutationVariables
> = gql`
  mutation GapFinderUpdateAiPriceById(
    $payload: GapFinderUpdateAiPriceByIdInput!
    $constraint: QueryStatementInput
  ) {
    gapFinderUpdateAiPriceById(payload: $payload, constraint: $constraint) {
      ...GapFinderAiPriceFields
    }
  }
  ${gapFinderAiPriceFields}
`;

export const updateMutation: TypedDocumentNode<
  GapFinderUpdateAiPricesMutation,
  GapFinderUpdateAiPricesMutationVariables
> = gql`
  mutation GapFinderUpdateAiPrices(
    $payload: GapFinderUpdateAiPricesInput!
    $query: QueryStatementInput
    $constraint: QueryStatementInput
  ) {
    gapFinderUpdateAiPrices(payload: $payload, query: $query, constraint: $constraint) {
      ...GapFinderAiPriceFields
    }
  }
  ${gapFinderAiPriceFields}
`;

export const deleteByIdMutation: TypedDocumentNode<
  GapFinderDeleteAiPriceByIdMutation,
  GapFinderDeleteAiPriceByIdMutationVariables
> = gql`
  mutation GapFinderDeleteAiPriceById($id: ID!, $constraint: QueryStatementInput) {
    gapFinderDeleteAiPriceById(id: $id, constraint: $constraint) {
      ...GapFinderAiPriceFields
    }
  }
  ${gapFinderAiPriceFields}
`;

export const deleteMutation: TypedDocumentNode<
  GapFinderDeleteAiPricesMutation,
  GapFinderDeleteAiPricesMutationVariables
> = gql`
  mutation GapFinderDeleteAiPrices($query: QueryStatementInput, $constraint: QueryStatementInput) {
    gapFinderDeleteAiPrices(query: $query, constraint: $constraint) {
      ...GapFinderAiPriceFields
    }
  }
  ${gapFinderAiPriceFields}
`;
