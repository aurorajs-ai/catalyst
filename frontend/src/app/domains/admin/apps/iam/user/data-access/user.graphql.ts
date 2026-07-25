/**
 * @aurora-catalyst-generated
 * @source cliter/iam/user.aurora.yaml
 */
import { type TypedDocumentNode } from '@apollo/client/core';
import {
  type IamDeleteUserByIdMutation,
  type IamDeleteUserByIdMutationVariables,
  type IamDeleteUsersMutation,
  type IamDeleteUsersMutationVariables,
  type IamFindUserByIdQuery,
  type IamFindUserByIdQueryVariables,
  type IamFindUserQuery,
  type IamFindUserQueryVariables,
  type IamForgotPasswordUserMutation,
  type IamForgotPasswordUserMutationVariables,
  type IamGetUsersQuery,
  type IamGetUsersQueryVariables,
  type IamPaginateUsersQuery,
  type IamPaginateUsersQueryVariables,
  type IamResetPasswordUserMutation,
  type IamResetPasswordUserMutationVariables,
  type IamUpdateUserByIdMutation,
  type IamUpdateUserByIdMutationVariables,
  type IamUpdateUsersMutation,
  type IamUpdateUsersMutationVariables,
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
    avatar
    mobile
    langId
    isTwoFactorAuthenticationEnabled
    twoFactorAuthenticationSecret
    rememberToken
    # SECURITY: password omitido a propósito (hash bcrypt, sensible) — NO re-añadir al
    # aceptar el .origin; el template lo re-propone en cada regen.
    meta
    createdAt
    updatedAt
  }
`;

// default methods
export const paginationQuery: TypedDocumentNode<
  IamPaginateUsersQuery,
  IamPaginateUsersQueryVariables
> = gql`
  query IamPaginateUsers($query: QueryStatementInput, $constraint: QueryStatementInput) {
    pagination: iamPaginateUsers(query: $query, constraint: $constraint) {
      total
      rows
      count
    }
  }
`;

export const getQuery: TypedDocumentNode<IamGetUsersQuery, IamGetUsersQueryVariables> = gql`
  query IamGetUsers($query: QueryStatementInput, $constraint: QueryStatementInput) {
    objects: iamGetUsers(query: $query, constraint: $constraint) {
      id
      ...IamUserFields
    }
  }
  ${iamUserFields}
`;

export const findByIdQuery: TypedDocumentNode<IamFindUserByIdQuery, IamFindUserByIdQueryVariables> =
  gql`
    query IamFindUserById($id: ID, $constraint: QueryStatementInput) {
      object: iamFindUserById(id: $id, constraint: $constraint) {
        id
        ...IamUserFields
      }
    }
    ${iamUserFields}
  `;

export const findQuery: TypedDocumentNode<IamFindUserQuery, IamFindUserQueryVariables> = gql`
  query IamFindUser($query: QueryStatementInput, $constraint: QueryStatementInput) {
    object: iamFindUser(query: $query, constraint: $constraint) {
      id
      ...IamUserFields
    }
  }
  ${iamUserFields}
`;

export const updateByIdMutation: TypedDocumentNode<
  IamUpdateUserByIdMutation,
  IamUpdateUserByIdMutationVariables
> = gql`
  mutation IamUpdateUserById($payload: IamUpdateUserByIdInput!, $constraint: QueryStatementInput) {
    iamUpdateUserById(payload: $payload, constraint: $constraint) {
      ...IamUserFields
    }
  }
  ${iamUserFields}
`;

export const updateMutation: TypedDocumentNode<
  IamUpdateUsersMutation,
  IamUpdateUsersMutationVariables
> = gql`
  mutation IamUpdateUsers(
    $payload: IamUpdateUsersInput!
    $query: QueryStatementInput
    $constraint: QueryStatementInput
  ) {
    iamUpdateUsers(payload: $payload, query: $query, constraint: $constraint) {
      ...IamUserFields
    }
  }
  ${iamUserFields}
`;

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

export const deleteMutation: TypedDocumentNode<
  IamDeleteUsersMutation,
  IamDeleteUsersMutationVariables
> = gql`
  mutation IamDeleteUsers($query: QueryStatementInput, $constraint: QueryStatementInput) {
    iamDeleteUsers(query: $query, constraint: $constraint) {
      ...IamUserFields
    }
  }
  ${iamUserFields}
`;
// Mutation additionalApis
export const forgotPasswordUserMutation: TypedDocumentNode<
  IamForgotPasswordUserMutation,
  IamForgotPasswordUserMutationVariables
> = gql`
  mutation IamForgotPasswordUser(
    $payload: IamUpdateUserByIdInput!
    $constraint: QueryStatementInput
  ) {
    iamForgotPasswordUser(payload: $payload, constraint: $constraint)
  }
`;
export const resetPasswordUserMutation: TypedDocumentNode<
  IamResetPasswordUserMutation,
  IamResetPasswordUserMutationVariables
> = gql`
  mutation IamResetPasswordUser(
    $payload: IamUpdateUserByIdInput!
    $constraint: QueryStatementInput
  ) {
    iamResetPasswordUser(payload: $payload, constraint: $constraint)
  }
`;
