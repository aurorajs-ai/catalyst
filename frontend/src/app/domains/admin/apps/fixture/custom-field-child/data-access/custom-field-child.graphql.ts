/**
 * @aurora-catalyst-generated
 * @source blueprint/fixture/custom-field-child.module.yaml
 */
import { type TypedDocumentNode } from '@apollo/client/core';
import {
  type FixtureCreateCustomFieldChildMutation,
  type FixtureCreateCustomFieldChildMutationVariables,
  type FixtureCreateCustomFieldChildrenMutation,
  type FixtureCreateCustomFieldChildrenMutationVariables,
  type FixtureCustomFieldChildFieldsFragment,
  type FixtureDeleteCustomFieldChildByIdMutation,
  type FixtureDeleteCustomFieldChildByIdMutationVariables,
  type FixtureDeleteCustomFieldChildrenMutation,
  type FixtureDeleteCustomFieldChildrenMutationVariables,
  type FixtureFindCustomFieldChildByIdQuery,
  type FixtureFindCustomFieldChildByIdQueryVariables,
  type FixtureFindCustomFieldChildQuery,
  type FixtureFindCustomFieldChildQueryVariables,
  type FixtureGetCustomFieldChildrenQuery,
  type FixtureGetCustomFieldChildrenQueryVariables,
  type FixturePaginateCustomFieldChildrenQuery,
  type FixturePaginateCustomFieldChildrenQueryVariables,
  type FixtureUpdateCustomFieldChildByIdMutation,
  type FixtureUpdateCustomFieldChildByIdMutationVariables,
  type FixtureUpdateCustomFieldChildrenMutation,
  type FixtureUpdateCustomFieldChildrenMutationVariables,
} from '@src/src/app/aurora.types';
import gql from 'graphql-tag';

export const fixtureCustomFieldChildFields: TypedDocumentNode<
  FixtureCustomFieldChildFieldsFragment,
  unknown
> = gql`
  fragment FixtureCustomFieldChildFields on FixtureCustomFieldChild {
    rowId
    parentId
    parent {
      id
      rowId
      code
      name
    }
    code
    name
    createdAt
    updatedAt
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
  FixturePaginateCustomFieldChildrenQuery,
  FixturePaginateCustomFieldChildrenQueryVariables
> = gql`
  query FixturePaginateCustomFieldChildren(
    $query: QueryStatementInput
    $constraint: QueryStatementInput
  ) {
    pagination: fixturePaginateCustomFieldChildren(query: $query, constraint: $constraint) {
      total
      rows
      count
    }
  }
`;

export const getQuery: TypedDocumentNode<
  FixtureGetCustomFieldChildrenQuery,
  FixtureGetCustomFieldChildrenQueryVariables
> = gql`
  query FixtureGetCustomFieldChildren(
    $query: QueryStatementInput
    $constraint: QueryStatementInput
  ) {
    objects: fixtureGetCustomFieldChildren(query: $query, constraint: $constraint) {
      id
      ...FixtureCustomFieldChildFields
    }
  }
  ${fixtureCustomFieldChildFields}
`;

export const findByIdQuery: TypedDocumentNode<
  FixtureFindCustomFieldChildByIdQuery,
  FixtureFindCustomFieldChildByIdQueryVariables
> = gql`
  query FixtureFindCustomFieldChildById($id: ID, $constraint: QueryStatementInput) {
    object: fixtureFindCustomFieldChildById(id: $id, constraint: $constraint) {
      id
      ...FixtureCustomFieldChildFields
    }
  }
  ${fixtureCustomFieldChildFields}
`;

export const findQuery: TypedDocumentNode<
  FixtureFindCustomFieldChildQuery,
  FixtureFindCustomFieldChildQueryVariables
> = gql`
  query FixtureFindCustomFieldChild($query: QueryStatementInput, $constraint: QueryStatementInput) {
    object: fixtureFindCustomFieldChild(query: $query, constraint: $constraint) {
      id
      ...FixtureCustomFieldChildFields
    }
  }
  ${fixtureCustomFieldChildFields}
`;

export const createMutation: TypedDocumentNode<
  FixtureCreateCustomFieldChildMutation,
  FixtureCreateCustomFieldChildMutationVariables
> = gql`
  mutation FixtureCreateCustomFieldChild($payload: FixtureCreateCustomFieldChildInput!) {
    fixtureCreateCustomFieldChild(payload: $payload) {
      ...FixtureCustomFieldChildFields
    }
  }
  ${fixtureCustomFieldChildFields}
`;

export const insertMutation: TypedDocumentNode<
  FixtureCreateCustomFieldChildrenMutation,
  FixtureCreateCustomFieldChildrenMutationVariables
> = gql`
  mutation FixtureCreateCustomFieldChildren($payload: [FixtureCreateCustomFieldChildInput]!) {
    fixtureCreateCustomFieldChildren(payload: $payload)
  }
`;

export const updateByIdMutation: TypedDocumentNode<
  FixtureUpdateCustomFieldChildByIdMutation,
  FixtureUpdateCustomFieldChildByIdMutationVariables
> = gql`
  mutation FixtureUpdateCustomFieldChildById(
    $payload: FixtureUpdateCustomFieldChildByIdInput!
    $constraint: QueryStatementInput
  ) {
    fixtureUpdateCustomFieldChildById(payload: $payload, constraint: $constraint) {
      ...FixtureCustomFieldChildFields
    }
  }
  ${fixtureCustomFieldChildFields}
`;

export const updateMutation: TypedDocumentNode<
  FixtureUpdateCustomFieldChildrenMutation,
  FixtureUpdateCustomFieldChildrenMutationVariables
> = gql`
  mutation FixtureUpdateCustomFieldChildren(
    $payload: FixtureUpdateCustomFieldChildrenInput!
    $query: QueryStatementInput
    $constraint: QueryStatementInput
  ) {
    fixtureUpdateCustomFieldChildren(payload: $payload, query: $query, constraint: $constraint) {
      ...FixtureCustomFieldChildFields
    }
  }
  ${fixtureCustomFieldChildFields}
`;

export const deleteByIdMutation: TypedDocumentNode<
  FixtureDeleteCustomFieldChildByIdMutation,
  FixtureDeleteCustomFieldChildByIdMutationVariables
> = gql`
  mutation FixtureDeleteCustomFieldChildById($id: ID!, $constraint: QueryStatementInput) {
    fixtureDeleteCustomFieldChildById(id: $id, constraint: $constraint) {
      ...FixtureCustomFieldChildFields
    }
  }
  ${fixtureCustomFieldChildFields}
`;

export const deleteMutation: TypedDocumentNode<
  FixtureDeleteCustomFieldChildrenMutation,
  FixtureDeleteCustomFieldChildrenMutationVariables
> = gql`
  mutation FixtureDeleteCustomFieldChildren(
    $query: QueryStatementInput
    $constraint: QueryStatementInput
  ) {
    fixtureDeleteCustomFieldChildren(query: $query, constraint: $constraint) {
      ...FixtureCustomFieldChildFields
    }
  }
  ${fixtureCustomFieldChildFields}
`;
