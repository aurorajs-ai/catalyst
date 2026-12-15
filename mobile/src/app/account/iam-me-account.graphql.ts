import { gql, type TypedDocumentNode } from '@apollo/client/core';
import type {
  IamMeAccountPermissionsQuery,
  IamMeAccountPermissionsQueryVariables,
} from '../aurora.types';

export const mePermissionsQuery: TypedDocumentNode<
  IamMeAccountPermissionsQuery,
  IamMeAccountPermissionsQueryVariables
> = gql`
  query IamMeAccountPermissions {
    iamMeAccount {
      id
      dPermissions
    }
  }
`;
