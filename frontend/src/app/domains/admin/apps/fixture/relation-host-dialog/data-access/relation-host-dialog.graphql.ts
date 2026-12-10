/**
 * @aurora-catalyst-generated
 * @source blueprint/fixture/relation-host-dialog.module.yaml
 */
import { type TypedDocumentNode } from '@apollo/client/core';
import {
  type FixtureCreateRelationHostDialogMutation,
  type FixtureCreateRelationHostDialogMutationVariables,
  type FixtureCreateRelationHostDialogsMutation,
  type FixtureCreateRelationHostDialogsMutationVariables,
  type FixtureDeleteRelationHostDialogByIdMutation,
  type FixtureDeleteRelationHostDialogByIdMutationVariables,
  type FixtureDeleteRelationHostDialogsMutation,
  type FixtureDeleteRelationHostDialogsMutationVariables,
  type FixtureFindRelationHostDialogByIdQuery,
  type FixtureFindRelationHostDialogByIdQueryVariables,
  type FixtureFindRelationHostDialogQuery,
  type FixtureFindRelationHostDialogQueryVariables,
  type FixtureGetRelationHostDialogsQuery,
  type FixtureGetRelationHostDialogsQueryVariables,
  type FixturePaginateRelationHostDialogsQuery,
  type FixturePaginateRelationHostDialogsQueryVariables,
  type FixtureRelationHostDialogFieldsFragment,
  type FixtureUpdateRelationHostDialogByIdMutation,
  type FixtureUpdateRelationHostDialogByIdMutationVariables,
  type FixtureUpdateRelationHostDialogsMutation,
  type FixtureUpdateRelationHostDialogsMutationVariables,
} from '@src/src/app/aurora.types';
import gql from 'graphql-tag';

export const fixtureRelationHostDialogFields: TypedDocumentNode<
  FixtureRelationHostDialogFieldsFragment,
  unknown
> = gql`
  fragment FixtureRelationHostDialogFields on FixtureRelationHostDialog {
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
    createdAt
    updatedAt
  }
`;

// default methods
export const paginationQuery: TypedDocumentNode<
  FixturePaginateRelationHostDialogsQuery,
  FixturePaginateRelationHostDialogsQueryVariables
> = gql`
  query FixturePaginateRelationHostDialogs(
    $query: QueryStatementInput
    $constraint: QueryStatementInput
  ) {
    pagination: fixturePaginateRelationHostDialogs(query: $query, constraint: $constraint) {
      total
      rows
      count
    }
  }
`;

export const getQuery: TypedDocumentNode<
  FixtureGetRelationHostDialogsQuery,
  FixtureGetRelationHostDialogsQueryVariables
> = gql`
  query FixtureGetRelationHostDialogs(
    $query: QueryStatementInput
    $constraint: QueryStatementInput
  ) {
    objects: fixtureGetRelationHostDialogs(query: $query, constraint: $constraint) {
      id
      ...FixtureRelationHostDialogFields
    }
  }
  ${fixtureRelationHostDialogFields}
`;

export const findByIdQuery: TypedDocumentNode<
  FixtureFindRelationHostDialogByIdQuery,
  FixtureFindRelationHostDialogByIdQueryVariables
> = gql`
  query FixtureFindRelationHostDialogById($id: ID, $constraint: QueryStatementInput) {
    object: fixtureFindRelationHostDialogById(id: $id, constraint: $constraint) {
      id
      ...FixtureRelationHostDialogFields
    }
  }
  ${fixtureRelationHostDialogFields}
`;

export const findQuery: TypedDocumentNode<
  FixtureFindRelationHostDialogQuery,
  FixtureFindRelationHostDialogQueryVariables
> = gql`
  query FixtureFindRelationHostDialog(
    $query: QueryStatementInput
    $constraint: QueryStatementInput
  ) {
    object: fixtureFindRelationHostDialog(query: $query, constraint: $constraint) {
      id
      ...FixtureRelationHostDialogFields
    }
  }
  ${fixtureRelationHostDialogFields}
`;

export const createMutation: TypedDocumentNode<
  FixtureCreateRelationHostDialogMutation,
  FixtureCreateRelationHostDialogMutationVariables
> = gql`
  mutation FixtureCreateRelationHostDialog($payload: FixtureCreateRelationHostDialogInput!) {
    fixtureCreateRelationHostDialog(payload: $payload) {
      ...FixtureRelationHostDialogFields
    }
  }
  ${fixtureRelationHostDialogFields}
`;

export const insertMutation: TypedDocumentNode<
  FixtureCreateRelationHostDialogsMutation,
  FixtureCreateRelationHostDialogsMutationVariables
> = gql`
  mutation FixtureCreateRelationHostDialogs($payload: [FixtureCreateRelationHostDialogInput]!) {
    fixtureCreateRelationHostDialogs(payload: $payload)
  }
`;

export const updateByIdMutation: TypedDocumentNode<
  FixtureUpdateRelationHostDialogByIdMutation,
  FixtureUpdateRelationHostDialogByIdMutationVariables
> = gql`
  mutation FixtureUpdateRelationHostDialogById(
    $payload: FixtureUpdateRelationHostDialogByIdInput!
    $constraint: QueryStatementInput
  ) {
    fixtureUpdateRelationHostDialogById(payload: $payload, constraint: $constraint) {
      ...FixtureRelationHostDialogFields
    }
  }
  ${fixtureRelationHostDialogFields}
`;

export const updateMutation: TypedDocumentNode<
  FixtureUpdateRelationHostDialogsMutation,
  FixtureUpdateRelationHostDialogsMutationVariables
> = gql`
  mutation FixtureUpdateRelationHostDialogs(
    $payload: FixtureUpdateRelationHostDialogsInput!
    $query: QueryStatementInput
    $constraint: QueryStatementInput
  ) {
    fixtureUpdateRelationHostDialogs(payload: $payload, query: $query, constraint: $constraint) {
      ...FixtureRelationHostDialogFields
    }
  }
  ${fixtureRelationHostDialogFields}
`;

export const deleteByIdMutation: TypedDocumentNode<
  FixtureDeleteRelationHostDialogByIdMutation,
  FixtureDeleteRelationHostDialogByIdMutationVariables
> = gql`
  mutation FixtureDeleteRelationHostDialogById($id: ID!, $constraint: QueryStatementInput) {
    fixtureDeleteRelationHostDialogById(id: $id, constraint: $constraint) {
      ...FixtureRelationHostDialogFields
    }
  }
  ${fixtureRelationHostDialogFields}
`;

export const deleteMutation: TypedDocumentNode<
  FixtureDeleteRelationHostDialogsMutation,
  FixtureDeleteRelationHostDialogsMutationVariables
> = gql`
  mutation FixtureDeleteRelationHostDialogs(
    $query: QueryStatementInput
    $constraint: QueryStatementInput
  ) {
    fixtureDeleteRelationHostDialogs(query: $query, constraint: $constraint) {
      ...FixtureRelationHostDialogFields
    }
  }
  ${fixtureRelationHostDialogFields}
`;
