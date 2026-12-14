/**
 * @aurora-catalyst-generated
 * @source blueprint/fixture/large-catalog-item.module.yaml
 */
import { type TypedDocumentNode } from '@apollo/client/core';
import {
  type FixtureCreateLargeCatalogItemMutation,
  type FixtureCreateLargeCatalogItemMutationVariables,
  type FixtureCreateLargeCatalogItemsMutation,
  type FixtureCreateLargeCatalogItemsMutationVariables,
  type FixtureDeleteLargeCatalogItemByIdMutation,
  type FixtureDeleteLargeCatalogItemByIdMutationVariables,
  type FixtureDeleteLargeCatalogItemsMutation,
  type FixtureDeleteLargeCatalogItemsMutationVariables,
  type FixtureFindLargeCatalogItemByIdQuery,
  type FixtureFindLargeCatalogItemByIdQueryVariables,
  type FixtureFindLargeCatalogItemQuery,
  type FixtureFindLargeCatalogItemQueryVariables,
  type FixtureGetLargeCatalogItemsQuery,
  type FixtureGetLargeCatalogItemsQueryVariables,
  type FixtureLargeCatalogItemFieldsFragment,
  type FixturePaginateLargeCatalogItemsQuery,
  type FixturePaginateLargeCatalogItemsQueryVariables,
  type FixtureUpdateLargeCatalogItemByIdMutation,
  type FixtureUpdateLargeCatalogItemByIdMutationVariables,
  type FixtureUpdateLargeCatalogItemsMutation,
  type FixtureUpdateLargeCatalogItemsMutationVariables,
} from '@src/src/app/aurora.types';
import gql from 'graphql-tag';

export const fixtureLargeCatalogItemFields: TypedDocumentNode<
  FixtureLargeCatalogItemFieldsFragment,
  unknown
> = gql`
  fragment FixtureLargeCatalogItemFields on FixtureLargeCatalogItem {
    rowId
    code
    name
    createdAt
    updatedAt
  }
`;

// default methods
export const paginationQuery: TypedDocumentNode<
  FixturePaginateLargeCatalogItemsQuery,
  FixturePaginateLargeCatalogItemsQueryVariables
> = gql`
  query FixturePaginateLargeCatalogItems(
    $query: QueryStatementInput
    $constraint: QueryStatementInput
  ) {
    pagination: fixturePaginateLargeCatalogItems(query: $query, constraint: $constraint) {
      total
      rows
      count
    }
  }
`;

export const getQuery: TypedDocumentNode<
  FixtureGetLargeCatalogItemsQuery,
  FixtureGetLargeCatalogItemsQueryVariables
> = gql`
  query FixtureGetLargeCatalogItems($query: QueryStatementInput, $constraint: QueryStatementInput) {
    objects: fixtureGetLargeCatalogItems(query: $query, constraint: $constraint) {
      id
      ...FixtureLargeCatalogItemFields
    }
  }
  ${fixtureLargeCatalogItemFields}
`;

export const findByIdQuery: TypedDocumentNode<
  FixtureFindLargeCatalogItemByIdQuery,
  FixtureFindLargeCatalogItemByIdQueryVariables
> = gql`
  query FixtureFindLargeCatalogItemById($id: ID, $constraint: QueryStatementInput) {
    object: fixtureFindLargeCatalogItemById(id: $id, constraint: $constraint) {
      id
      ...FixtureLargeCatalogItemFields
    }
  }
  ${fixtureLargeCatalogItemFields}
`;

export const findQuery: TypedDocumentNode<
  FixtureFindLargeCatalogItemQuery,
  FixtureFindLargeCatalogItemQueryVariables
> = gql`
  query FixtureFindLargeCatalogItem($query: QueryStatementInput, $constraint: QueryStatementInput) {
    object: fixtureFindLargeCatalogItem(query: $query, constraint: $constraint) {
      id
      ...FixtureLargeCatalogItemFields
    }
  }
  ${fixtureLargeCatalogItemFields}
`;

export const createMutation: TypedDocumentNode<
  FixtureCreateLargeCatalogItemMutation,
  FixtureCreateLargeCatalogItemMutationVariables
> = gql`
  mutation FixtureCreateLargeCatalogItem($payload: FixtureCreateLargeCatalogItemInput!) {
    fixtureCreateLargeCatalogItem(payload: $payload) {
      ...FixtureLargeCatalogItemFields
    }
  }
  ${fixtureLargeCatalogItemFields}
`;

export const insertMutation: TypedDocumentNode<
  FixtureCreateLargeCatalogItemsMutation,
  FixtureCreateLargeCatalogItemsMutationVariables
> = gql`
  mutation FixtureCreateLargeCatalogItems($payload: [FixtureCreateLargeCatalogItemInput]!) {
    fixtureCreateLargeCatalogItems(payload: $payload)
  }
`;

export const updateByIdMutation: TypedDocumentNode<
  FixtureUpdateLargeCatalogItemByIdMutation,
  FixtureUpdateLargeCatalogItemByIdMutationVariables
> = gql`
  mutation FixtureUpdateLargeCatalogItemById(
    $payload: FixtureUpdateLargeCatalogItemByIdInput!
    $constraint: QueryStatementInput
  ) {
    fixtureUpdateLargeCatalogItemById(payload: $payload, constraint: $constraint) {
      ...FixtureLargeCatalogItemFields
    }
  }
  ${fixtureLargeCatalogItemFields}
`;

export const updateMutation: TypedDocumentNode<
  FixtureUpdateLargeCatalogItemsMutation,
  FixtureUpdateLargeCatalogItemsMutationVariables
> = gql`
  mutation FixtureUpdateLargeCatalogItems(
    $payload: FixtureUpdateLargeCatalogItemsInput!
    $query: QueryStatementInput
    $constraint: QueryStatementInput
  ) {
    fixtureUpdateLargeCatalogItems(payload: $payload, query: $query, constraint: $constraint) {
      ...FixtureLargeCatalogItemFields
    }
  }
  ${fixtureLargeCatalogItemFields}
`;

export const deleteByIdMutation: TypedDocumentNode<
  FixtureDeleteLargeCatalogItemByIdMutation,
  FixtureDeleteLargeCatalogItemByIdMutationVariables
> = gql`
  mutation FixtureDeleteLargeCatalogItemById($id: ID!, $constraint: QueryStatementInput) {
    fixtureDeleteLargeCatalogItemById(id: $id, constraint: $constraint) {
      ...FixtureLargeCatalogItemFields
    }
  }
  ${fixtureLargeCatalogItemFields}
`;

export const deleteMutation: TypedDocumentNode<
  FixtureDeleteLargeCatalogItemsMutation,
  FixtureDeleteLargeCatalogItemsMutationVariables
> = gql`
  mutation FixtureDeleteLargeCatalogItems(
    $query: QueryStatementInput
    $constraint: QueryStatementInput
  ) {
    fixtureDeleteLargeCatalogItems(query: $query, constraint: $constraint) {
      ...FixtureLargeCatalogItemFields
    }
  }
  ${fixtureLargeCatalogItemFields}
`;
