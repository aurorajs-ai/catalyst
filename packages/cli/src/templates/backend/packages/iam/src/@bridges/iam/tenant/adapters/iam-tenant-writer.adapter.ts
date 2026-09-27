/**
 * Supplier-side adapter for the IIamTenantWriter port.
 *
 * Implements per-row create/update/delete operations for IAM tenants, as
 * needed by the business-partner-portal (BPP) provisioning transaction.
 *
 * Zero-leak variant: registered in IamModule.providers (not BridgesModule),
 * so internal IAM handlers never need to be exported wholesale. BridgesModule
 * maps the port token via `useExisting` from the exported adapter.
 *
 * See: openspec/changes/add-bpp-iam-provisioning/design.md — D3.
 */
import type { IamCreateTenantInput } from '@api/graphql.js';
import {
  IamCreateTenantHandler,
  IamDeleteTenantByIdHandler,
  IamUpdateTenantByIdHandler,
} from '@app/iam/tenant/index.js';
import type { RepositoryOptions } from '@aurorajs.dev/core-back';
import { Injectable } from '@nestjs/common';
import type { IamTenantWriterUpdateAttrs, IIamTenantWriter } from '../ports/index.js';

@Injectable()
export class IamTenantWriterAdapter implements IIamTenantWriter {
  constructor(
    private readonly createHandler: IamCreateTenantHandler,
    private readonly updateByIdHandler: IamUpdateTenantByIdHandler,
    private readonly deleteByIdHandler: IamDeleteTenantByIdHandler,
  ) {}

  async create(
    input: IamCreateTenantInput,
    options: RepositoryOptions,
    managedBy: string,
  ): Promise<void> {
    // No currentAccount: this write never carries accountIds (BPP's provisioning input is
    // {id, parentId, name, code, isActive} only — see provisionTenantForBusinessPartnerCreate),
    // so IamCreateTenantHandler's tenant-scope guard never evaluates it. Passing undefined here
    // is correct, not a bypass: the guard fires on accountIds, and this call never sets it.
    await this.createHandler.main(input, undefined, {
      timezone: process.env.TZ,
      repositoryOptions: options,
      meta: { managedBy },
    });
  }

  async update(
    id: string,
    attrs: IamTenantWriterUpdateAttrs,
    options: RepositoryOptions,
    managedBy: string,
  ): Promise<void> {
    // Pass-through: IamUpdateTenantByIdHandler already runs Obj.diff against
    // the persisted row, so forwarding a partial/unchanged attrs bag is safe.
    // No currentAccount: IamTenantWriterUpdateAttrs (name/code/isActive) can never carry
    // accountIds or parentId, so the tenant-scope guard never evaluates it either.
    await this.updateByIdHandler.main({ id, ...attrs }, undefined, undefined, {
      timezone: process.env.TZ,
      repositoryOptions: options,
      meta: { managedBy },
    });
  }

  async deleteById(id: string, options: RepositoryOptions, managedBy: string): Promise<void> {
    await this.deleteByIdHandler.main(id, undefined, {
      timezone: process.env.TZ,
      repositoryOptions: options,
      meta: { managedBy },
    });
  }
}
