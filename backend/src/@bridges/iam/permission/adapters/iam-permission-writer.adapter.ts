/**
 * Supplier-side adapter for the IIamPermissionWriter port.
 *
 * Implements per-row create/find/delete/attach operations for IAM permissions,
 * as needed by the Hub registration and deprovisioning transactions.
 *
 * Zero-leak variant: registered in IamModule.providers (not BridgesModule),
 * so internal IAM services never need to be exported. BridgesModule maps the
 * port token via `useExisting` from the exported adapter.
 *
 * See: openspec/changes/add-hub-per-app-access-permission/design.md — D2a
 */
import {
  IamCreatePermissionsService,
  IamDeletePermissionByIdService,
  IamFindPermissionService,
} from '@app/iam/permission';
import {
  IamCreatePermissionsRolesService,
  IamDeletePermissionsRolesService,
  IamGetPermissionsRolesService,
} from '@app/iam/permission-role';
import { IamFindRoleByIdService } from '@app/iam/role';
import type { RepositoryOptions } from '@aurorajs.dev/core-back';
import { Operator } from '@aurorajs.dev/core-common';
import { Injectable, Logger } from '@nestjs/common';
import type { IamPermissionWriterInput, IIamPermissionWriter } from '@bridges/iam/permission/ports';

@Injectable()
export class IamPermissionWriterAdapter implements IIamPermissionWriter {
  private readonly logger = new Logger(IamPermissionWriterAdapter.name);

  constructor(
    private readonly createService: IamCreatePermissionsService,
    private readonly findService: IamFindPermissionService,
    private readonly deleteByIdService: IamDeletePermissionByIdService,
    private readonly createPermissionsRolesService: IamCreatePermissionsRolesService,
    private readonly deletePermissionsRolesService: IamDeletePermissionsRolesService,
    private readonly getPermissionsRolesService: IamGetPermissionsRolesService,
    private readonly findRoleByIdService: IamFindRoleByIdService,
  ) {}

  async createForBoundedContext(
    input: IamPermissionWriterInput,
    options: RepositoryOptions,
  ): Promise<void> {
    await this.createService.main(
      [{ id: input.id, name: input.name, boundedContextId: input.boundedContextId }],
      {
        timezone: process.env.TZ,
        repositoryOptions: options,
      },
    );
  }

  async findIdByName(name: string, options?: RepositoryOptions): Promise<string | null> {
    const permission = await this.findService.main(
      { where: { name: { [Operator.eq]: name } } },
      undefined,
      {
        timezone: process.env.TZ,
        repositoryOptions: options ?? {},
      },
    );
    return permission?.id ?? null;
  }

  async deleteByName(name: string, options: RepositoryOptions): Promise<void> {
    const handlerMeta = {
      timezone: process.env.TZ,
      repositoryOptions: options,
    };

    // Resolve the permission id first (by name)
    const permission = await this.findService.main(
      { where: { name: { [Operator.eq]: name } } },
      undefined,
      handlerMeta,
    );

    if (!permission?.id) return;

    const permissionId = permission.id;

    // Leaf-first: delete permission_role pivot rows before the permission itself
    await this.deletePermissionsRolesService.main(
      { where: { permissionId: { [Operator.eq]: permissionId } } },
      undefined,
      handlerMeta,
    );

    await this.deleteByIdService.main(permissionId, undefined, handlerMeta);
  }

  async attachToRole(
    permissionId: string,
    roleId: string,
    options: RepositoryOptions,
  ): Promise<void> {
    const handlerMeta = {
      timezone: process.env.TZ,
      repositoryOptions: options,
    };

    // Guard: verify the role exists before inserting the pivot.
    // If the role is absent (e.g. bootstrap role not yet seeded on first boot),
    // log and return — a true no-op that matches the "best-effort" contract.
    // The IamBootstrapSeeder self-heals on the next boot, at which point the
    // HubPerAppPermissionSeeder's attachToRole call will succeed.
    //
    // Role lookup runs WITHOUT the caller's transaction (we pass fresh metadata):
    // the role is committed data and must be visible even when called inside an
    // open write transaction. Using the caller's transaction object would make
    // the lookup transaction-scoped, which is unnecessary for a committed lookup.
    const roleHandlerMeta = {
      timezone: process.env.TZ,
      repositoryOptions: { auditing: null },
    };
    const role = await this.findRoleByIdService.main(roleId, undefined, roleHandlerMeta);
    if (!role) {
      this.logger.warn(
        `attachToRole: role "${roleId}" not found — skipping pivot insert for permission "${permissionId}"`,
      );
      return;
    }

    // Idempotent: check for existing pivot before inserting
    const existing = await this.getPermissionsRolesService.main(
      { where: { permissionId: { [Operator.eq]: permissionId }, roleId: { [Operator.eq]: roleId } } },
      undefined,
      handlerMeta,
    );

    if (existing && existing.length > 0) return;

    await this.createPermissionsRolesService.main(
      [{ permissionId, roleId }],
      handlerMeta,
    );
  }
}
