/**
 * @aurora-catalyst-generated
 * @source blueprint/fixture/relation-host-view-grid-multiple-item.module.yaml
 */
import { type TypedDocumentNode } from '@apollo/client/core';
import {
  type FixtureCreateRelationHostViewGridMultipleItemsMutation,
  type FixtureCreateRelationHostViewGridMultipleItemsMutationVariables,
  type FixtureDeleteRelationHostViewGridMultipleItemsMutation,
  type FixtureDeleteRelationHostViewGridMultipleItemsMutationVariables,
  type FixtureGetRelationHostViewGridMultipleItemsQuery,
  type FixtureGetRelationHostViewGridMultipleItemsQueryVariables,
  type FixtureRelationHostViewGridMultipleItemFieldsFragment,
} from '@src/src/app/aurora.types';
import gql from 'graphql-tag';

export const fixtureRelationHostViewGridMultipleItemFields: TypedDocumentNode<
  FixtureRelationHostViewGridMultipleItemFieldsFragment,
  unknown
> = gql`
  fragment FixtureRelationHostViewGridMultipleItemFields on FixtureRelationHostViewGridMultipleItem {
    relationHostView {
      id
      rowId
      code
    }
    gridMultipleItem {
      id
      rowId
      code
      name
    }
  }
`;

// default methods

export const getQuery: TypedDocumentNode<
  FixtureGetRelationHostViewGridMultipleItemsQuery,
  FixtureGetRelationHostViewGridMultipleItemsQueryVariables
> = gql`
  query FixtureGetRelationHostViewGridMultipleItems(
    $query: QueryStatementInput
    $constraint: QueryStatementInput
  ) {
    objects: fixtureGetRelationHostViewGridMultipleItems(query: $query, constraint: $constraint) {
      relationHostViewId
      gridMultipleItemId
      ...FixtureRelationHostViewGridMultipleItemFields
    }
  }
  ${fixtureRelationHostViewGridMultipleItemFields}
`;

export const insertMutation: TypedDocumentNode<
  FixtureCreateRelationHostViewGridMultipleItemsMutation,
  FixtureCreateRelationHostViewGridMultipleItemsMutationVariables
> = gql`
  mutation FixtureCreateRelationHostViewGridMultipleItems(
    $payload: [FixtureCreateRelationHostViewGridMultipleItemInput]!
  ) {
    fixtureCreateRelationHostViewGridMultipleItems(payload: $payload)
  }
`;

export const deleteMutation: TypedDocumentNode<
  FixtureDeleteRelationHostViewGridMultipleItemsMutation,
  FixtureDeleteRelationHostViewGridMultipleItemsMutationVariables
> = gql`
  mutation FixtureDeleteRelationHostViewGridMultipleItems(
    $query: QueryStatementInput
    $constraint: QueryStatementInput
  ) {
    fixtureDeleteRelationHostViewGridMultipleItems(query: $query, constraint: $constraint) {
      ...FixtureRelationHostViewGridMultipleItemFields
    }
  }
  ${fixtureRelationHostViewGridMultipleItemFields}
`;
