/**
 * @aurora-catalyst-generated
 * @source blueprint/fixture/stateful-item.module.yaml
 */
import { type TypedDocumentNode } from '@apollo/client/core';
import {
  type FixtureCreateStatefulItemMutation,
  type FixtureCreateStatefulItemMutationVariables,
  type FixtureDeleteStatefulItemByIdMutation,
  type FixtureDeleteStatefulItemByIdMutationVariables,
  type FixtureFindStatefulItemByIdQuery,
  type FixtureFindStatefulItemByIdQueryVariables,
  type FixtureFindStatefulItemQuery,
  type FixtureFindStatefulItemQueryVariables,
  type FixtureGetStatefulItemsQuery,
  type FixtureGetStatefulItemsQueryVariables,
  type FixturePaginateStatefulItemsQuery,
  type FixturePaginateStatefulItemsQueryVariables,
  type FixtureStatefulItemFieldsFragment,
  type FixtureTransitionStatefulItemMutation,
  type FixtureTransitionStatefulItemMutationVariables,
  type FixtureUpdateStatefulItemByIdMutation,
  type FixtureUpdateStatefulItemByIdMutationVariables,
} from '@src/src/app/aurora.types';
import gql from 'graphql-tag';

export const fixtureStatefulItemFields: TypedDocumentNode<
  FixtureStatefulItemFieldsFragment,
  unknown
> = gql`
  fragment FixtureStatefulItemFields on FixtureStatefulItem {
    rowId
    code
    channel
    stateId
    state {
      id
      rowId
      code
      nameI18n
      translatedLocales
      color
      isInitial
      isMinimum
      sort
    }
    createdAt
    updatedAt
  }
`;

// default methods
export const paginationQuery: TypedDocumentNode<
  FixturePaginateStatefulItemsQuery,
  FixturePaginateStatefulItemsQueryVariables
> = gql`
  query FixturePaginateStatefulItems(
    $query: QueryStatementInput
    $constraint: QueryStatementInput
  ) {
    pagination: fixturePaginateStatefulItems(query: $query, constraint: $constraint) {
      total
      rows
      count
    }
  }
`;

export const getQuery: TypedDocumentNode<
  FixtureGetStatefulItemsQuery,
  FixtureGetStatefulItemsQueryVariables
> = gql`
  query FixtureGetStatefulItems($query: QueryStatementInput, $constraint: QueryStatementInput) {
    objects: fixtureGetStatefulItems(query: $query, constraint: $constraint) {
      id
      ...FixtureStatefulItemFields
    }
  }
  ${fixtureStatefulItemFields}
`;

export const findByIdQuery: TypedDocumentNode<
  FixtureFindStatefulItemByIdQuery,
  FixtureFindStatefulItemByIdQueryVariables
> = gql`
  query FixtureFindStatefulItemById($id: ID, $constraint: QueryStatementInput) {
    object: fixtureFindStatefulItemById(id: $id, constraint: $constraint) {
      id
      ...FixtureStatefulItemFields
    }
  }
  ${fixtureStatefulItemFields}
`;

export const findQuery: TypedDocumentNode<
  FixtureFindStatefulItemQuery,
  FixtureFindStatefulItemQueryVariables
> = gql`
  query FixtureFindStatefulItem($query: QueryStatementInput, $constraint: QueryStatementInput) {
    object: fixtureFindStatefulItem(query: $query, constraint: $constraint) {
      id
      ...FixtureStatefulItemFields
    }
  }
  ${fixtureStatefulItemFields}
`;

export const createMutation: TypedDocumentNode<
  FixtureCreateStatefulItemMutation,
  FixtureCreateStatefulItemMutationVariables
> = gql`
  mutation FixtureCreateStatefulItem($payload: FixtureCreateStatefulItemInput!) {
    fixtureCreateStatefulItem(payload: $payload) {
      ...FixtureStatefulItemFields
    }
  }
  ${fixtureStatefulItemFields}
`;

export const updateByIdMutation: TypedDocumentNode<
  FixtureUpdateStatefulItemByIdMutation,
  FixtureUpdateStatefulItemByIdMutationVariables
> = gql`
  mutation FixtureUpdateStatefulItemById(
    $payload: FixtureUpdateStatefulItemByIdInput!
    $constraint: QueryStatementInput
  ) {
    fixtureUpdateStatefulItemById(payload: $payload, constraint: $constraint) {
      ...FixtureStatefulItemFields
    }
  }
  ${fixtureStatefulItemFields}
`;

export const deleteByIdMutation: TypedDocumentNode<
  FixtureDeleteStatefulItemByIdMutation,
  FixtureDeleteStatefulItemByIdMutationVariables
> = gql`
  mutation FixtureDeleteStatefulItemById($id: ID!, $constraint: QueryStatementInput) {
    fixtureDeleteStatefulItemById(id: $id, constraint: $constraint) {
      ...FixtureStatefulItemFields
    }
  }
  ${fixtureStatefulItemFields}
`;

// Mutation additionalApis
// MANUALLY MAINTAINED — re-apply after regen: the scaffold reuses the update input and returns a
// boolean, while the operation takes FixtureTransitionStatefulItemInput and returns the item.
export const transitionStatefulItemMutation: TypedDocumentNode<
  FixtureTransitionStatefulItemMutation,
  FixtureTransitionStatefulItemMutationVariables
> = gql`
  mutation FixtureTransitionStatefulItem($payload: FixtureTransitionStatefulItemInput!) {
    fixtureTransitionStatefulItem(payload: $payload) {
      ...FixtureStatefulItemFields
    }
  }
  ${fixtureStatefulItemFields}
`;
