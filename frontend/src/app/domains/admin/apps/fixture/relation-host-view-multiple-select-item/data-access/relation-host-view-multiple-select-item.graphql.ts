/**
 * @aurora-catalyst-generated
 * @source blueprint/fixture/relation-host-view-multiple-select-item.module.yaml
 */
import { type TypedDocumentNode } from '@apollo/client/core';
import { type FixtureRelationHostViewMultipleSelectItemFieldsFragment } from '@src/src/app/aurora.types';
import gql from 'graphql-tag';

export const fixtureRelationHostViewMultipleSelectItemFields: TypedDocumentNode<
  FixtureRelationHostViewMultipleSelectItemFieldsFragment,
  unknown
> = gql`
  fragment FixtureRelationHostViewMultipleSelectItemFields on FixtureRelationHostViewMultipleSelectItem {
    relationHostView {
      id
      rowId
      code
    }
    multipleSelectItem {
      id
      rowId
      code
      name
    }
  }
`;

// default methods
