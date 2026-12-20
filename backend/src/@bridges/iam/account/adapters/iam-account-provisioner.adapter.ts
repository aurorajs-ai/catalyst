/**
 * Supplier-side adapter for the IIamAccountProvisioner port.
 *
 * Implements provisioning (via IamCreateAccountHandler, which already creates
 * the embedded IamUser and computes dPermissions/dTenants/dApplicationCodes),
 * syncing (via IamUpdateAccountByIdHandler — see `syncAccount` below), and
 * deprovisioning (leaf-first: IamUser before IamAccount — the FK has no
 * cascade) for the business-partner-portal (BPP) contact lifecycle.
 *
 * Zero-leak variant: registered in IamModule.providers (not BridgesModule),
 * so internal IAM handlers never need to be exported wholesale. BridgesModule
 * maps the port token via `useExisting` from the exported adapter.
 *
 * `syncAccount` delegates to `IamUpdateAccountByIdHandler` ONLY — that handler
 * already accepts a NESTED `payload.user` (typed `IamUpdateUserByIdInput`)
 * and cascades the user update itself (resolving the REAL linked user id
 * internally via its own `relations: { user: true }` find, overriding
 * whatever id this adapter supplies). There is deliberately no separate call
 * to `IamUpdateUserByIdHandler` — it would duplicate that internal cascade.
 *
 * See: openspec/changes/add-bpp-iam-provisioning/design.md — D5, D6; the
 * judgment-day follow-up that added `syncAccount` (true→true branch of
 * `syncAccountForPartnerContactUpdate` was a no-op).
 */
import type {
  IamAccount,
  IamCreateAccountInput,
  IamUpdateAccountByIdInput,
  IamUpdateUserByIdInput,
} from '@api/graphql.js';
import {
  IamCreateAccountHandler,
  IamDeleteAccountByIdHandler,
  IamUpdateAccountByIdHandler,
} from '@app/iam/account/index.js';
import { IamDeleteUserByIdHandler } from '@app/iam/user/index.js';
import type { RepositoryOptions } from '@aurorajs.dev/core-back';
import { Injectable } from '@nestjs/common';
import type { IamAccountSyncAttrs, IIamAccountProvisioner } from '../ports/index.js';

@Injectable()
export class IamAccountProvisionerAdapter implements IIamAccountProvisioner {
  constructor(
    private readonly createAccountHandler: IamCreateAccountHandler,
    private readonly updateAccountByIdHandler: IamUpdateAccountByIdHandler,
    private readonly deleteUserByIdHandler: IamDeleteUserByIdHandler,
    private readonly deleteAccountByIdHandler: IamDeleteAccountByIdHandler,
  ) {}

  async provision(
    input: IamCreateAccountInput,
    currentAccount: IamAccount,
    options: RepositoryOptions,
    managedBy: string,
  ): Promise<IamAccount> {
    return this.createAccountHandler.main(input, currentAccount, {
      timezone: process.env.TZ,
      repositoryOptions: options,
      meta: { managedBy },
    });
  }

  async syncAccount(
    accountId: string,
    attrs: IamAccountSyncAttrs,
    currentAccount: IamAccount,
    options: RepositoryOptions,
    managedBy: string,
  ): Promise<void> {
    const payload: IamUpdateAccountByIdInput = { id: accountId };

    if (attrs.email !== undefined) {
      // Keep username consistent with email — mirrors how provisionContactAccount
      // derives username from the contact's email at creation time.
      payload.email = attrs.email;
      payload.username = attrs.email;
    }

    if (attrs.tenantId !== undefined) {
      // Direct membership only — a BPP-provisioned account's hasAddChildTenants stays false
      // (set at creation and never touched here), so no expansion is needed or intended.
      payload.tenantIds = [attrs.tenantId];
    }

    const userAttrs: IamUpdateUserByIdInput = { id: accountId }; // overwritten internally
    let hasUserAttrs = false;
    if (attrs.name !== undefined) {
      userAttrs.name = attrs.name;
      hasUserAttrs = true;
    }
    if (attrs.surname !== undefined) {
      userAttrs.surname = attrs.surname;
      hasUserAttrs = true;
    }
    if (attrs.password) {
      // Only set when a NON-EMPTY password is supplied — omitting the key
      // (rather than sending '' or undefined) is what lets the reset be
      // opt-in per D5/D6's "leave blank to keep current" rule.
      userAttrs.password = attrs.password;
      hasUserAttrs = true;
    }

    if (hasUserAttrs) {
      payload.user = userAttrs;
    }

    await this.updateAccountByIdHandler.main(payload, currentAccount, undefined, {
      timezone: process.env.TZ,
      repositoryOptions: options,
      meta: { managedBy },
    });
  }

  async deprovision(
    accountId: string,
    userId: string,
    options: RepositoryOptions,
    managedBy: string,
  ): Promise<void> {
    const handlerMeta = {
      timezone: process.env.TZ,
      repositoryOptions: options,
      meta: { managedBy },
    };

    // Leaf-first: IamUser.accountId → IamAccount has no cascade; delete the
    // user BEFORE the account to avoid an FK violation.
    // System caller (no account), like the account delete below.
    await this.deleteUserByIdHandler.main(userId, undefined, undefined, handlerMeta);
    // System caller (no account): if a managed account ever held SUDO, this delete fails with 401
    // by BR-IAM-ACCOUNT-018 and rolls back the caller's transaction.
    await this.deleteAccountByIdHandler.main(accountId, undefined, undefined, handlerMeta);
  }
}
