/**
 * @aurora-catalyst-generated
 * @source blueprint/fixture/relation-host-view.module.yaml
 */
import { type TypedDocumentNode } from '@apollo/client/core';
import {
  type FixtureCreateRelationHostViewMutation,
  type FixtureCreateRelationHostViewMutationVariables,
  type FixtureCreateRelationHostViewsMutation,
  type FixtureCreateRelationHostViewsMutationVariables,
  type FixtureDeleteRelationHostViewByIdMutation,
  type FixtureDeleteRelationHostViewByIdMutationVariables,
  type FixtureDeleteRelationHostViewsMutation,
  type FixtureDeleteRelationHostViewsMutationVariables,
  type FixtureFindRelationHostViewByIdQuery,
  type FixtureFindRelationHostViewByIdQueryVariables,
  type FixtureFindRelationHostViewQuery,
  type FixtureFindRelationHostViewQueryVariables,
  type FixtureGetRelationHostViewsQuery,
  type FixtureGetRelationHostViewsQueryVariables,
  type FixturePaginateRelationHostViewsQuery,
  type FixturePaginateRelationHostViewsQueryVariables,
  type FixtureRelationHostViewFieldsFragment,
  type FixtureUpdateRelationHostViewByIdMutation,
  type FixtureUpdateRelationHostViewByIdMutationVariables,
  type FixtureUpdateRelationHostViewsMutation,
  type FixtureUpdateRelationHostViewsMutationVariables,
} from '@src/src/app/aurora.types';
import gql from 'graphql-tag';

export const fixtureRelationHostViewFields: TypedDocumentNode<
  FixtureRelationHostViewFieldsFragment,
  unknown
> = gql`
  fragment FixtureRelationHostViewFields on FixtureRelationHostView {
    rowId
    code
    selectItemId
    selectItem {
      id
      rowId
      code
      name
    }
    searchItemId
    searchItem {
      id
      rowId
      code
      name
    }
    asyncItemId
    asyncItem {
      id
      rowId
      code
      name
    }
    gridItemId
    gridItem {
      id
      rowId
      code
      name
    }
    multipleSelectItems {
      id
      rowId
      code
      name
    }
    multipleSearchItems {
      id
      rowId
      code
      name
    }
    asyncMultipleItems {
      id
      rowId
      code
      name
    }
    gridMultipleItems {
      id
      rowId
      code
      name
    }
    createdAt
    updatedAt
  }
`;

// default methods
export const paginationQuery: TypedDocumentNode<
  FixturePaginateRelationHostViewsQuery,
  FixturePaginateRelationHostViewsQueryVariables
> = gql`
  query FixturePaginateRelationHostViews(
    $query: QueryStatementInput
    $constraint: QueryStatementInput
  ) {
    pagination: fixturePaginateRelationHostViews(query: $query, constraint: $constraint) {
      total
      rows
      count
    }
  }
`;

export const getQuery: TypedDocumentNode<
  FixtureGetRelationHostViewsQuery,
  FixtureGetRelationHostViewsQueryVariables
> = gql`
  query FixtureGetRelationHostViews($query: QueryStatementInput, $constraint: QueryStatementInput) {
    objects: fixtureGetRelationHostViews(query: $query, constraint: $constraint) {
      id
      ...FixtureRelationHostViewFields
    }
  }
  ${fixtureRelationHostViewFields}
`;

export const findByIdQuery: TypedDocumentNode<
  FixtureFindRelationHostViewByIdQuery,
  FixtureFindRelationHostViewByIdQueryVariables
> = gql`
  query FixtureFindRelationHostViewById($id: ID, $constraint: QueryStatementInput) {
    object: fixtureFindRelationHostViewById(id: $id, constraint: $constraint) {
      id
      ...FixtureRelationHostViewFields
    }
  }
  ${fixtureRelationHostViewFields}
`;

export const findQuery: TypedDocumentNode<
  FixtureFindRelationHostViewQuery,
  FixtureFindRelationHostViewQueryVariables
> = gql`
  query FixtureFindRelationHostView($query: QueryStatementInput, $constraint: QueryStatementInput) {
    object: fixtureFindRelationHostView(query: $query, constraint: $constraint) {
      id
      ...FixtureRelationHostViewFields
    }
  }
  ${fixtureRelationHostViewFields}
`;

export const createMutation: TypedDocumentNode<
  FixtureCreateRelationHostViewMutation,
  FixtureCreateRelationHostViewMutationVariables
> = gql`
  mutation FixtureCreateRelationHostView($payload: FixtureCreateRelationHostViewInput!) {
    fixtureCreateRelationHostView(payload: $payload) {
      ...FixtureRelationHostViewFields
    }
  }
  ${fixtureRelationHostViewFields}
`;

export const insertMutation: TypedDocumentNode<
  FixtureCreateRelationHostViewsMutation,
  FixtureCreateRelationHostViewsMutationVariables
> = gql`
  mutation FixtureCreateRelationHostViews($payload: [FixtureCreateRelationHostViewInput]!) {
    fixtureCreateRelationHostViews(payload: $payload)
  }
`;

export const updateByIdMutation: TypedDocumentNode<
  FixtureUpdateRelationHostViewByIdMutation,
  FixtureUpdateRelationHostViewByIdMutationVariables
> = gql`
  mutation FixtureUpdateRelationHostViewById(
    $payload: FixtureUpdateRelationHostViewByIdInput!
    $constraint: QueryStatementInput
  ) {
    fixtureUpdateRelationHostViewById(payload: $payload, constraint: $constraint) {
      ...FixtureRelationHostViewFields
    }
  }
  ${fixtureRelationHostViewFields}
`;

export const updateMutation: TypedDocumentNode<
  FixtureUpdateRelationHostViewsMutation,
  FixtureUpdateRelationHostViewsMutationVariables
> = gql`
  mutation FixtureUpdateRelationHostViews(
    $payload: FixtureUpdateRelationHostViewsInput!
    $query: QueryStatementInput
    $constraint: QueryStatementInput
  ) {
    fixtureUpdateRelationHostViews(payload: $payload, query: $query, constraint: $constraint) {
      ...FixtureRelationHostViewFields
    }
  }
  ${fixtureRelationHostViewFields}
`;

export const deleteByIdMutation: TypedDocumentNode<
  FixtureDeleteRelationHostViewByIdMutation,
  FixtureDeleteRelationHostViewByIdMutationVariables
> = gql`
  mutation FixtureDeleteRelationHostViewById($id: ID!, $constraint: QueryStatementInput) {
    fixtureDeleteRelationHostViewById(id: $id, constraint: $constraint) {
      ...FixtureRelationHostViewFields
    }
  }
  ${fixtureRelationHostViewFields}
`;

export const deleteMutation: TypedDocumentNode<
  FixtureDeleteRelationHostViewsMutation,
  FixtureDeleteRelationHostViewsMutationVariables
> = gql`
  mutation FixtureDeleteRelationHostViews(
    $query: QueryStatementInput
    $constraint: QueryStatementInput
  ) {
    fixtureDeleteRelationHostViews(query: $query, constraint: $constraint) {
      ...FixtureRelationHostViewFields
    }
  }
  ${fixtureRelationHostViewFields}
`;
