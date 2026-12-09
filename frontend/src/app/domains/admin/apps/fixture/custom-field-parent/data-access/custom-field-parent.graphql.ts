/**
 * @aurora-catalyst-generated
 * @source blueprint/fixture/custom-field-parent.module.yaml
 */
import { type TypedDocumentNode } from '@apollo/client/core';
import {
  type FixtureCreateCustomFieldParentMutation,
  type FixtureCreateCustomFieldParentMutationVariables,
  type FixtureCreateCustomFieldParentsMutation,
  type FixtureCreateCustomFieldParentsMutationVariables,
  type FixtureCustomFieldParentFieldsFragment,
  type FixtureDeleteCustomFieldParentByIdMutation,
  type FixtureDeleteCustomFieldParentByIdMutationVariables,
  type FixtureDeleteCustomFieldParentsMutation,
  type FixtureDeleteCustomFieldParentsMutationVariables,
  type FixtureFindCustomFieldParentByIdQuery,
  type FixtureFindCustomFieldParentByIdQueryVariables,
  type FixtureFindCustomFieldParentQuery,
  type FixtureFindCustomFieldParentQueryVariables,
  type FixtureGetCustomFieldParentsQuery,
  type FixtureGetCustomFieldParentsQueryVariables,
  type FixturePaginateCustomFieldParentsQuery,
  type FixturePaginateCustomFieldParentsQueryVariables,
  type FixtureUpdateCustomFieldParentByIdMutation,
  type FixtureUpdateCustomFieldParentByIdMutationVariables,
  type FixtureUpdateCustomFieldParentsMutation,
  type FixtureUpdateCustomFieldParentsMutationVariables,
} from '@src/src/app/aurora.types';
import gql from 'graphql-tag';

export const fixtureCustomFieldParentFields: TypedDocumentNode<
  FixtureCustomFieldParentFieldsFragment,
  unknown
> = gql`
  fragment FixtureCustomFieldParentFields on FixtureCustomFieldParent {
    rowId
    code
    name
    createdAt
    updatedAt
    translatedLocales
    customFieldValues {
      id
      definitionId
      valueText
      valueNumber
      valueDate
      valueBoolean
      valueOptionId
      valueOptionIds
    }
  }
`;

// default methods
export const paginationQuery: TypedDocumentNode<
  FixturePaginateCustomFieldParentsQuery,
  FixturePaginateCustomFieldParentsQueryVariables
> = gql`
  query FixturePaginateCustomFieldParents(
    $query: QueryStatementInput
    $constraint: QueryStatementInput
  ) {
    pagination: fixturePaginateCustomFieldParents(query: $query, constraint: $constraint) {
      total
      rows
      count
    }
  }
`;

export const getQuery: TypedDocumentNode<
  FixtureGetCustomFieldParentsQuery,
  FixtureGetCustomFieldParentsQueryVariables
> = gql`
  query FixtureGetCustomFieldParents(
    $query: QueryStatementInput
    $constraint: QueryStatementInput
  ) {
    objects: fixtureGetCustomFieldParents(query: $query, constraint: $constraint) {
      id
      ...FixtureCustomFieldParentFields
    }
  }
  ${fixtureCustomFieldParentFields}
`;

export const findByIdQuery: TypedDocumentNode<
  FixtureFindCustomFieldParentByIdQuery,
  FixtureFindCustomFieldParentByIdQueryVariables
> = gql`
  query FixtureFindCustomFieldParentById($id: ID, $constraint: QueryStatementInput) {
    object: fixtureFindCustomFieldParentById(id: $id, constraint: $constraint) {
      id
      ...FixtureCustomFieldParentFields
    }
  }
  ${fixtureCustomFieldParentFields}
`;

export const findQuery: TypedDocumentNode<
  FixtureFindCustomFieldParentQuery,
  FixtureFindCustomFieldParentQueryVariables
> = gql`
  query FixtureFindCustomFieldParent(
    $query: QueryStatementInput
    $constraint: QueryStatementInput
  ) {
    object: fixtureFindCustomFieldParent(query: $query, constraint: $constraint) {
      id
      ...FixtureCustomFieldParentFields
    }
  }
  ${fixtureCustomFieldParentFields}
`;

export const createMutation: TypedDocumentNode<
  FixtureCreateCustomFieldParentMutation,
  FixtureCreateCustomFieldParentMutationVariables
> = gql`
  mutation FixtureCreateCustomFieldParent($payload: FixtureCreateCustomFieldParentInput!) {
    fixtureCreateCustomFieldParent(payload: $payload) {
      ...FixtureCustomFieldParentFields
    }
  }
  ${fixtureCustomFieldParentFields}
`;

export const insertMutation: TypedDocumentNode<
  FixtureCreateCustomFieldParentsMutation,
  FixtureCreateCustomFieldParentsMutationVariables
> = gql`
  mutation FixtureCreateCustomFieldParents($payload: [FixtureCreateCustomFieldParentInput]!) {
    fixtureCreateCustomFieldParents(payload: $payload)
  }
`;

export const updateByIdMutation: TypedDocumentNode<
  FixtureUpdateCustomFieldParentByIdMutation,
  FixtureUpdateCustomFieldParentByIdMutationVariables
> = gql`
  mutation FixtureUpdateCustomFieldParentById(
    $payload: FixtureUpdateCustomFieldParentByIdInput!
    $constraint: QueryStatementInput
  ) {
    fixtureUpdateCustomFieldParentById(payload: $payload, constraint: $constraint) {
      ...FixtureCustomFieldParentFields
    }
  }
  ${fixtureCustomFieldParentFields}
`;

export const updateMutation: TypedDocumentNode<
  FixtureUpdateCustomFieldParentsMutation,
  FixtureUpdateCustomFieldParentsMutationVariables
> = gql`
  mutation FixtureUpdateCustomFieldParents(
    $payload: FixtureUpdateCustomFieldParentsInput!
    $query: QueryStatementInput
    $constraint: QueryStatementInput
  ) {
    fixtureUpdateCustomFieldParents(payload: $payload, query: $query, constraint: $constraint) {
      ...FixtureCustomFieldParentFields
    }
  }
  ${fixtureCustomFieldParentFields}
`;

export const deleteByIdMutation: TypedDocumentNode<
  FixtureDeleteCustomFieldParentByIdMutation,
  FixtureDeleteCustomFieldParentByIdMutationVariables
> = gql`
  mutation FixtureDeleteCustomFieldParentById($id: ID!, $constraint: QueryStatementInput) {
    fixtureDeleteCustomFieldParentById(id: $id, constraint: $constraint) {
      ...FixtureCustomFieldParentFields
    }
  }
  ${fixtureCustomFieldParentFields}
`;

export const deleteMutation: TypedDocumentNode<
  FixtureDeleteCustomFieldParentsMutation,
  FixtureDeleteCustomFieldParentsMutationVariables
> = gql`
  mutation FixtureDeleteCustomFieldParents(
    $query: QueryStatementInput
    $constraint: QueryStatementInput
  ) {
    fixtureDeleteCustomFieldParents(query: $query, constraint: $constraint) {
      ...FixtureCustomFieldParentFields
    }
  }
  ${fixtureCustomFieldParentFields}
`;
