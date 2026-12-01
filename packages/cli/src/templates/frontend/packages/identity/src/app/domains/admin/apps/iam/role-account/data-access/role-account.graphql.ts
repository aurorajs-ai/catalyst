/**
 * @aurora-catalyst-generated
 * @source blueprint/iam/role-account.module.yaml
 */
import { type TypedDocumentNode } from '@apollo/client/core';
import { type IamRoleAccountFieldsFragment } from '@src/src/app/aurora.types';
import gql from 'graphql-tag';

export const iamRoleAccountFields: TypedDocumentNode<IamRoleAccountFieldsFragment, unknown> = gql`
  fragment IamRoleAccountFields on IamRoleAccount {
    role {
      id
      rowId
      name
      code
      defaultRedirection
      hasHiddenVerticalNavigation
      isMaster
    }
    account {
      id
      rowId
      type
      code
      email
      username
      isActive
      tags
      scopes
      dApplicationCodes
      dPermissions
      dTenants
      dAncestorTenants
      hasAddChildTenants
      meta
      managedBy
    }
  }
`;

// default methods
