/**
 * @aurora-catalyst-generated
 * @source blueprint/fixture/relation-host-view-async-multiple-item.module.yaml
 */
import { type TypedDocumentNode } from '@apollo/client/core';
import { type FixtureRelationHostViewAsyncMultipleItemFieldsFragment } from '@src/src/app/aurora.types';
import gql from 'graphql-tag';

export const fixtureRelationHostViewAsyncMultipleItemFields: TypedDocumentNode<
  FixtureRelationHostViewAsyncMultipleItemFieldsFragment,
  unknown
> = gql`
  fragment FixtureRelationHostViewAsyncMultipleItemFields on FixtureRelationHostViewAsyncMultipleItem {
    relationHostView {
      id
      rowId
      code
    }
    asyncMultipleItem {
      id
      rowId
      code
      name
    }
  }
`;

// default methods
