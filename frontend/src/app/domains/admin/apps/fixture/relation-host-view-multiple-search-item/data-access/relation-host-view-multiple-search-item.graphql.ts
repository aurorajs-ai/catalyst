/**
 * @aurora-catalyst-generated
 * @source blueprint/fixture/relation-host-view-multiple-search-item.module.yaml
 */
import { type TypedDocumentNode } from '@apollo/client/core';
import { type FixtureRelationHostViewMultipleSearchItemFieldsFragment } from '@src/src/app/aurora.types';
import gql from 'graphql-tag';

export const fixtureRelationHostViewMultipleSearchItemFields: TypedDocumentNode<
  FixtureRelationHostViewMultipleSearchItemFieldsFragment,
  unknown
> = gql`
  fragment FixtureRelationHostViewMultipleSearchItemFields on FixtureRelationHostViewMultipleSearchItem {
    relationHostView {
      id
      rowId
      code
    }
    multipleSearchItem {
      id
      rowId
      code
      name
    }
  }
`;

// default methods
