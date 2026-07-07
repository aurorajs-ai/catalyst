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
import type { IamCreateTenantInput } from '@api/graphql';
import {
  IamCreateTenantHandler,
  IamDeleteTenantByIdHandler,
  IamUpdateTenantByIdHandler,
} from '@app/iam/tenant';
import type { RepositoryOptions } from '@aurorajs.dev/core-back';
import { Injectable } from '@nestjs/common';
import type { IamTenantWriterUpdateAttrs, IIamTenantWriter } from '../ports';

@Injectable()
export class IamTenantWriterAdapter implements IIamTenantWriter {
  constructor(
    private readonly createHandler: IamCreateTenantHandler,
    private readonly updateByIdHandler: IamUpdateTenantByIdHandler,
    private readonly deleteByIdHandler: IamDeleteTenantByIdHandler,
  ) {}

  async create(input: IamCreateTenantInput, options: RepositoryOptions): Promise<void> {
    await this.createHandler.main(input, {
      timezone: process.env.TZ,
      repositoryOptions: options,
    });
  }

  async update(
    id: string,
    attrs: IamTenantWriterUpdateAttrs,
    options: RepositoryOptions,
  ): Promise<void> {
    // Pass-through: IamUpdateTenantByIdHandler already runs Obj.diff against
    // the persisted row, so forwarding a partial/unchanged attrs bag is safe.
    await this.updateByIdHandler.main({ id, ...attrs }, undefined, {
      timezone: process.env.TZ,
      repositoryOptions: options,
    });
  }

  async deleteById(id: string, options: RepositoryOptions): Promise<void> {
    await this.deleteByIdHandler.main(id, undefined, {
      timezone: process.env.TZ,
      repositoryOptions: options,
    });
  }
}
