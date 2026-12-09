/**
 * @aurora-catalyst-generated
 * @source blueprint/iam/tenant-account.module.yaml
 */
import { type TypedDocumentNode } from '@apollo/client/core';
import { type IamTenantAccountFieldsFragment } from '@src/src/app/aurora.types';
import gql from 'graphql-tag';

export const iamTenantAccountFields: TypedDocumentNode<IamTenantAccountFieldsFragment, unknown> =
  gql`
    fragment IamTenantAccountFields on IamTenantAccount {
      tenant {
        id
        rowId
        name
        code
        logo
        isActive
        meta
        managedBy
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
