/**
 * Supplier-side adapter for the IIamAccountProvisioner port.
 *
 * Implements provisioning (via IamCreateAccountHandler, which already creates
 * the embedded IamUser and computes dPermissions/dTenants/dApplicationCodes)
 * and deprovisioning (leaf-first: IamUser before IamAccount — the FK has no
 * cascade) for the business-partner-portal (BPP) contact lifecycle.
 *
 * Zero-leak variant: registered in IamModule.providers (not BridgesModule),
 * so internal IAM handlers never need to be exported wholesale. BridgesModule
 * maps the port token via `useExisting` from the exported adapter.
 *
 * See: openspec/changes/add-bpp-iam-provisioning/design.md — D5, D6.
 */
import type { IamAccount, IamCreateAccountInput } from '@api/graphql';
import { IamCreateAccountHandler, IamDeleteAccountByIdHandler } from '@app/iam/account';
import { IamDeleteUserByIdHandler } from '@app/iam/user';
import type { RepositoryOptions } from '@aurorajs.dev/core-back';
import { Injectable } from '@nestjs/common';
import type { IIamAccountProvisioner } from '../ports';

@Injectable()
export class IamAccountProvisionerAdapter implements IIamAccountProvisioner {
  constructor(
    private readonly createAccountHandler: IamCreateAccountHandler,
    private readonly deleteUserByIdHandler: IamDeleteUserByIdHandler,
    private readonly deleteAccountByIdHandler: IamDeleteAccountByIdHandler,
  ) {}

  async provision(
    input: IamCreateAccountInput,
    currentAccount: IamAccount,
    options: RepositoryOptions,
  ): Promise<IamAccount> {
    return this.createAccountHandler.main(input, currentAccount, {
      timezone: process.env.TZ,
      repositoryOptions: options,
    });
  }

  async deprovision(accountId: string, userId: string, options: RepositoryOptions): Promise<void> {
    const handlerMeta = {
      timezone: process.env.TZ,
      repositoryOptions: options,
    };

    // Leaf-first: IamUser.accountId → IamAccount has no cascade; delete the
    // user BEFORE the account to avoid an FK violation.
    await this.deleteUserByIdHandler.main(userId, undefined, handlerMeta);
    await this.deleteAccountByIdHandler.main(accountId, undefined, handlerMeta);
  }
}
