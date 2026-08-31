import gql from 'graphql-tag';

export const oAuthCreateToken = gql`
  mutation oAuthCreateToken($payload: OAuthCreateTokenInput!) {
    oAuthCreateToken(payload: $payload) {
      accessToken
      refreshToken
    }
  }
`;

export const oAuthRevokeToken = gql`
  mutation oAuthRevokeToken($payload: OAuthRevokeTokenInput!) {
    oAuthRevokeToken(payload: $payload)
  }
`;

// Deliberately NOT `OAuthTokens`: the impersonation response has no `refreshToken` field at all
// (access-token-only, non-renewable — see design D4). `OAuthImpersonateTokens` is the distinct
// GraphQL type declared in `backend/src/@api/o-auth/flows/graphql/flows.graphql`.
export const oAuthCreateImpersonateToken = gql`
  mutation oAuthCreateImpersonateToken($payload: OAuthCreateImpersonateTokenInput!) {
    oAuthCreateImpersonateToken(payload: $payload) {
      accessToken
      tokenType
      expiresIn
    }
  }
`;

// `iamForgotPasswordUserMutation`/`iamResetPasswordUserMutation` were removed here — they
// duplicated the `IamForgotPasswordUser`/`IamResetPasswordUser` operation names now emitted by the
// GENERATED `iam/user` module (its `additionalApis` config), which is validated correct against the
// schema and already has zero consumers here (both were unused stubs — see
// `authentication-aurora-adapter.service.ts`'s `forgotPassword`/`resetPassword` TODOs). When those
// TODOs get implemented, import `forgotPasswordUserMutation`/`resetPasswordUserMutation` from
// `iam/user/data-access/user.graphql` instead of redeclaring them here.
