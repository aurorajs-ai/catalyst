/**
 * @aurora-catalyst-generated
 * @source blueprint/fixture/small-catalog-item.module.yaml
 */
import { type TypedDocumentNode } from '@apollo/client/core';
import {
  type FixtureCreateSmallCatalogItemMutation,
  type FixtureCreateSmallCatalogItemMutationVariables,
  type FixtureCreateSmallCatalogItemsMutation,
  type FixtureCreateSmallCatalogItemsMutationVariables,
  type FixtureDeleteSmallCatalogItemByIdMutation,
  type FixtureDeleteSmallCatalogItemByIdMutationVariables,
  type FixtureDeleteSmallCatalogItemsMutation,
  type FixtureDeleteSmallCatalogItemsMutationVariables,
  type FixtureFindSmallCatalogItemByIdQuery,
  type FixtureFindSmallCatalogItemByIdQueryVariables,
  type FixtureFindSmallCatalogItemQuery,
  type FixtureFindSmallCatalogItemQueryVariables,
  type FixtureGetSmallCatalogItemsQuery,
  type FixtureGetSmallCatalogItemsQueryVariables,
  type FixturePaginateSmallCatalogItemsQuery,
  type FixturePaginateSmallCatalogItemsQueryVariables,
  type FixtureSmallCatalogItemFieldsFragment,
  type FixtureUpdateSmallCatalogItemByIdMutation,
  type FixtureUpdateSmallCatalogItemByIdMutationVariables,
  type FixtureUpdateSmallCatalogItemsMutation,
  type FixtureUpdateSmallCatalogItemsMutationVariables,
} from '@src/src/app/aurora.types';
import gql from 'graphql-tag';

export const fixtureSmallCatalogItemFields: TypedDocumentNode<
  FixtureSmallCatalogItemFieldsFragment,
  unknown
> = gql`
  fragment FixtureSmallCatalogItemFields on FixtureSmallCatalogItem {
    rowId
    code
    name
    createdAt
    updatedAt
  }
`;

// default methods
export const paginationQuery: TypedDocumentNode<
  FixturePaginateSmallCatalogItemsQuery,
  FixturePaginateSmallCatalogItemsQueryVariables
> = gql`
  query FixturePaginateSmallCatalogItems(
    $query: QueryStatementInput
    $constraint: QueryStatementInput
  ) {
    pagination: fixturePaginateSmallCatalogItems(query: $query, constraint: $constraint) {
      total
      rows
      count
    }
  }
`;

export const getQuery: TypedDocumentNode<
  FixtureGetSmallCatalogItemsQuery,
  FixtureGetSmallCatalogItemsQueryVariables
> = gql`
  query FixtureGetSmallCatalogItems($query: QueryStatementInput, $constraint: QueryStatementInput) {
    objects: fixtureGetSmallCatalogItems(query: $query, constraint: $constraint) {
      id
      ...FixtureSmallCatalogItemFields
    }
  }
  ${fixtureSmallCatalogItemFields}
`;

export const findByIdQuery: TypedDocumentNode<
  FixtureFindSmallCatalogItemByIdQuery,
  FixtureFindSmallCatalogItemByIdQueryVariables
> = gql`
  query FixtureFindSmallCatalogItemById($id: ID, $constraint: QueryStatementInput) {
    object: fixtureFindSmallCatalogItemById(id: $id, constraint: $constraint) {
      id
      ...FixtureSmallCatalogItemFields
    }
  }
  ${fixtureSmallCatalogItemFields}
`;

export const findQuery: TypedDocumentNode<
  FixtureFindSmallCatalogItemQuery,
  FixtureFindSmallCatalogItemQueryVariables
> = gql`
  query FixtureFindSmallCatalogItem($query: QueryStatementInput, $constraint: QueryStatementInput) {
    object: fixtureFindSmallCatalogItem(query: $query, constraint: $constraint) {
      id
      ...FixtureSmallCatalogItemFields
    }
  }
  ${fixtureSmallCatalogItemFields}
`;

export const createMutation: TypedDocumentNode<
  FixtureCreateSmallCatalogItemMutation,
  FixtureCreateSmallCatalogItemMutationVariables
> = gql`
  mutation FixtureCreateSmallCatalogItem($payload: FixtureCreateSmallCatalogItemInput!) {
    fixtureCreateSmallCatalogItem(payload: $payload) {
      ...FixtureSmallCatalogItemFields
    }
  }
  ${fixtureSmallCatalogItemFields}
`;

export const insertMutation: TypedDocumentNode<
  FixtureCreateSmallCatalogItemsMutation,
  FixtureCreateSmallCatalogItemsMutationVariables
> = gql`
  mutation FixtureCreateSmallCatalogItems($payload: [FixtureCreateSmallCatalogItemInput]!) {
    fixtureCreateSmallCatalogItems(payload: $payload)
  }
`;

export const updateByIdMutation: TypedDocumentNode<
  FixtureUpdateSmallCatalogItemByIdMutation,
  FixtureUpdateSmallCatalogItemByIdMutationVariables
> = gql`
  mutation FixtureUpdateSmallCatalogItemById(
    $payload: FixtureUpdateSmallCatalogItemByIdInput!
    $constraint: QueryStatementInput
  ) {
    fixtureUpdateSmallCatalogItemById(payload: $payload, constraint: $constraint) {
      ...FixtureSmallCatalogItemFields
    }
  }
  ${fixtureSmallCatalogItemFields}
`;

export const updateMutation: TypedDocumentNode<
  FixtureUpdateSmallCatalogItemsMutation,
  FixtureUpdateSmallCatalogItemsMutationVariables
> = gql`
  mutation FixtureUpdateSmallCatalogItems(
    $payload: FixtureUpdateSmallCatalogItemsInput!
    $query: QueryStatementInput
    $constraint: QueryStatementInput
  ) {
    fixtureUpdateSmallCatalogItems(payload: $payload, query: $query, constraint: $constraint) {
      ...FixtureSmallCatalogItemFields
    }
  }
  ${fixtureSmallCatalogItemFields}
`;

export const deleteByIdMutation: TypedDocumentNode<
  FixtureDeleteSmallCatalogItemByIdMutation,
  FixtureDeleteSmallCatalogItemByIdMutationVariables
> = gql`
  mutation FixtureDeleteSmallCatalogItemById($id: ID!, $constraint: QueryStatementInput) {
    fixtureDeleteSmallCatalogItemById(id: $id, constraint: $constraint) {
      ...FixtureSmallCatalogItemFields
    }
  }
  ${fixtureSmallCatalogItemFields}
`;

export const deleteMutation: TypedDocumentNode<
  FixtureDeleteSmallCatalogItemsMutation,
  FixtureDeleteSmallCatalogItemsMutationVariables
> = gql`
  mutation FixtureDeleteSmallCatalogItems(
    $query: QueryStatementInput
    $constraint: QueryStatementInput
  ) {
    fixtureDeleteSmallCatalogItems(query: $query, constraint: $constraint) {
      ...FixtureSmallCatalogItemFields
    }
  }
  ${fixtureSmallCatalogItemFields}
`;
