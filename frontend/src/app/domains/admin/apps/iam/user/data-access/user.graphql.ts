/**
 * @aurora-catalyst-generated
 * @source blueprint/iam/user.module.yaml
 */
import { type TypedDocumentNode } from '@apollo/client/core';
import {
  type IamDeleteUserByIdMutation,
  type IamDeleteUserByIdMutationVariables,
  type IamUserFieldsFragment,
} from '@src/src/app/aurora.types';
import gql from 'graphql-tag';

export const iamUserFields: TypedDocumentNode<IamUserFieldsFragment, unknown> = gql`
  fragment IamUserFields on IamUser {
    rowId
    accountId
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
      meta
    }
    name
    surname
    mobile
    langId
    isTwoFactorAuthenticationEnabled
    twoFactorAuthenticationLastUsedStep
    twoFactorAuthenticationFailedAttempts
    twoFactorAuthenticationLockedUntil
    twoFactorAuthenticationChallengeExpiresAt
    rememberTokenExpiresAt
    meta
    failedLoginAttempts
    lockedUntil
    createdAt
    updatedAt
  }
`;

// default methods

export const deleteByIdMutation: TypedDocumentNode<
  IamDeleteUserByIdMutation,
  IamDeleteUserByIdMutationVariables
> = gql`
  mutation IamDeleteUserById($id: ID!, $constraint: QueryStatementInput) {
    iamDeleteUserById(id: $id, constraint: $constraint) {
      ...IamUserFields
    }
  }
  ${iamUserFields}
`;
