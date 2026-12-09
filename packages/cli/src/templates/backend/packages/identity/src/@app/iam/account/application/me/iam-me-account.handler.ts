/**
 * @aurora-catalyst-generated
 * @source blueprint/iam/account.module.yaml
 */
import { IamAccount } from '@api/graphql.js';
import { Injectable } from '@nestjs/common';

@Injectable()
export class IamMeAccountHandler {
  /**
   * Returns the authenticated account as resolved from the request context by the active
   * authentication strategy. The transport supplies `currentAccount` (the `AuthenticatedAccount`
   * the JWT guard placed on the request); this handler surfaces it unchanged — NO database read,
   * so it behaves identically under any `OAUTH_STRATEGY` (local-provider or aurora-hub). See
   * OpenSpec change `add-iam-me-account` (D1).
   */
  main(currentAccount: IamAccount): IamAccount {
    return currentAccount;
  }
}
