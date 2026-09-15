/**
 * @aurora-catalyst-generated
 * @source cliter/iam/account.aurora.yaml
 */
import {
  IamAccount,
  IamAccountTypeEnum,
  IamUpdateAccountByIdInput,
  IamUpdateUserByIdInput,
} from '@api/graphql';
import { IamFindAccountByIdService } from '@app/iam/account/application/find/iam-find-account-by-id.service';
import { IamGetAccountsService } from '@app/iam/account/application/get/iam-get-accounts.service';
import { IamUpdateAccountByIdPayload } from '@app/iam/account/application/iam-account.payload-types';
import { IamUpdateAccountByIdService } from '@app/iam/account/application/update/iam-update-account-by-id.service';
import { IamAccountFieldSchema } from '@app/iam/account/domain';
import { IamGetRolesService } from '@app/iam/role';
import { AccountPermissions, iamCreatePermissionsFromRoles, IamPermissions } from '@app/iam/shared';
import { IamGetTenantsService } from '@app/iam/tenant';
import { IamUpdateUserByIdService } from '@app/iam/user';
import {
  ApplySchema,
  Arr,
  EmitEvent,
  HandlerMeta,
  Obj,
  QueryStatement,
  type WhereClause,
} from '@aurorajs.dev/core-back';
import { IAM_CLIENT_READER, IIamClientReader } from '@bridges/iam/client';
import { ConflictException, Inject, Injectable, NotFoundException } from '@nestjs/common';
import { EventEmitter2 } from '@nestjs/event-emitter';

@Injectable()
export class IamUpdateAccountByIdHandler {
  constructor(
    private readonly eventEmitter: EventEmitter2,
    private readonly updateByIdService: IamUpdateAccountByIdService,
    private readonly findByIdService: IamFindAccountByIdService,
    private readonly getAccountsService: IamGetAccountsService,
    private readonly getRolesService: IamGetRolesService,
    private readonly getTenantsService: IamGetTenantsService,
    @Inject(IAM_CLIENT_READER)
    private readonly clientReader: IIamClientReader,
    private readonly userUpdateByIdService: IamUpdateUserByIdService,
  ) {}

  /**
   * @rule BR-IAM-ACCOUNT-003 — dApplicationCodes/dPermissions/dTenants are readonly for clients.
   */
  @EmitEvent('iam.account.updated')
  @ApplySchema({ schema: IamAccountFieldSchema, operation: 'update' })
  async main(
    payload: IamUpdateAccountByIdInput,
    currentAccount: IamAccount,
    constraint?: QueryStatement,
    handlerMeta?: HandlerMeta,
  ): Promise<IamAccount> {
    // #region fetch existing account with user relation
    const existing = await this.findByIdService.main(
      payload.id,
      { relations: { user: true } } satisfies QueryStatement,
      handlerMeta,
    );

    if (!existing) {
      throw new NotFoundException(`IamAccount with id: ${payload.id}, not found`);
    }
    // #endregion

    // #region type immutability (product decision: no conversion path — delete + recreate instead)
    if (payload.type !== undefined && payload.type !== existing.type) {
      throw new ConflictException({
        message: `The account type cannot be changed once created (current: ${existing.type})`,
        translation: 'iam.error.typeImmutable',
        placeholders: { type: existing.type },
      });
    }
    // #endregion

    // #region uniqueness validation (excluding self)
    const orClauses: WhereClause[] = [];
    if (payload.username && payload.username !== existing.username) {
      orClauses.push({ username: { eq: payload.username } });
    }
    if (payload.email && payload.email !== existing.email) {
      orClauses.push({ email: { eq: payload.email } });
    }
    if (payload.code && payload.code !== existing.code) {
      orClauses.push({ code: { eq: payload.code } });
    }

    if (orClauses.length > 0) {
      const collisions = await this.getAccountsService.main({
        where: { or: orClauses },
      });

      if (collisions.length > 0) {
        if (payload.email && collisions.some((c) => c.email === payload.email)) {
          throw new ConflictException({
            message: `The email ${payload.email} already exists`,
            translation: 'iam.error.uniqueEmail',
            placeholders: { email: payload.email },
          });
        }
        if (payload.code && collisions.some((c) => c.code === payload.code)) {
          throw new ConflictException({
            message: `The code ${payload.code} already exists`,
            translation: 'iam.error.uniqueCode',
            placeholders: { code: payload.code },
          });
        }
        if (payload.username && collisions.some((c) => c.username === payload.username)) {
          throw new ConflictException({
            message: `The username ${payload.username} already exists`,
            translation: 'iam.error.uniqueUsername',
            placeholders: { username: payload.username },
          });
        }
      }
    }
    // #endregion

    // #region recompute derived fields on delta
    let computedApplicationCodes: string[] | undefined;
    if (payload.clientId && payload.clientId !== existing.clientId) {
      const newClient = await this.clientReader.findByIdWithApplications(payload.clientId);
      computedApplicationCodes = newClient.applicationCodes;
    }

    let computedPermissions: AccountPermissions | undefined;
    if (Array.isArray(payload.roleIds)) {
      const roleIds = payload.roleIds.filter((id): id is string => Boolean(id));
      const roles =
        roleIds.length > 0
          ? await this.getRolesService.main({
              where: { id: { in: roleIds } },
              relations: { permissions: true },
            } satisfies QueryStatement)
          : [];
      computedPermissions = iamCreatePermissionsFromRoles(roles);
    }
    // #endregion

    // #region permission escalation check (only when roles change)
    if (computedPermissions) {
      const callerPermissions = (currentAccount?.dPermissions as { all?: string[] })?.all ?? [];
      if (
        !callerPermissions.includes(IamPermissions.SUDO) &&
        !Arr.contained(computedPermissions.all, callerPermissions)
      ) {
        throw new ConflictException({
          statusCode: 401,
          message: 'Insufficient permissions to update account with these roles',
          translation: 'iam.error.insufficientPermissions',
        });
      }
    }
    // #endregion

    // #region expand child tenants
    let resolvedTenantIds: string[] | undefined;
    if (Array.isArray(payload.tenantIds)) {
      const incomingTenantIds = payload.tenantIds.filter((id): id is string => Boolean(id));
      resolvedTenantIds = incomingTenantIds;
      if (payload.hasAddChildTenants && incomingTenantIds.length > 0) {
        const tenants = await this.getTenantsService.main();
        const tenantTreeNodes = tenants
          .filter((tenant): tenant is typeof tenant & { id: string } => Boolean(tenant?.id))
          .map((tenant) => ({ ...tenant, parentId: tenant.parentId ?? '' }));
        const expanded = new Set<string>();
        for (const tenantId of incomingTenantIds) {
          expanded.add(tenantId);
          for (const descendant of Obj.getNestedObjectsFromParentId(tenantTreeNodes, tenantId)) {
            expanded.add(descendant.id);
          }
        }
        resolvedTenantIds = [...expanded];
      }
    }
    // #endregion

    // #region update account (with diff to skip unchanged fields)
    // dApplicationCodes / dPermissions / dTenants are derived OUTPUT columns, readonly in the
    // field schema: a client-supplied value is rejected by @ApplySchema before main() runs, so
    // `payload` can never carry them. They reach enrichedPayload only through the computed*/
    // resolved* variables below, assigned on IamUpdateAccountByIdPayload — the internal type
    // that keeps them assignable for this write. See
    // openspec/changes/archive/*-reject-client-supplied-derived-account-columns/design.md D2.
    const enrichedPayload: IamUpdateAccountByIdPayload = { ...payload };
    if (computedApplicationCodes !== undefined) {
      enrichedPayload.dApplicationCodes = computedApplicationCodes;
    }
    if (computedPermissions !== undefined) {
      enrichedPayload.dPermissions = computedPermissions;
    }
    if (resolvedTenantIds !== undefined) {
      enrichedPayload.tenantIds = resolvedTenantIds;
      enrichedPayload.dTenants = resolvedTenantIds;
    }

    // HR-PERSISTENCE-001: compute this delta with Obj.diffAtomic, never Obj.diff.
    // Obj.diff recurses into arrays/objects and would emit only the changed
    // fragment, which then overwrites the whole column on persist (silent
    // data loss, reproduced twice in production) — see
    // cliter/harness-rules/persistence-integrity.md.
    const dataToUpdate = Obj.diffAtomic(enrichedPayload, existing);

    await this.updateByIdService.main({ ...dataToUpdate, id: payload.id }, constraint, handlerMeta);
    // #endregion

    // #region update user (if USER and payload.user provided)
    const existingUser = (existing as IamAccount & { user?: { id?: string } }).user;
    if (existing.type === IamAccountTypeEnum.USER && payload.user && existingUser?.id) {
      const userPayload: IamUpdateUserByIdInput = {
        ...payload.user,
        id: existingUser.id,
      };
      if (
        userPayload.password === '' ||
        userPayload.password === null ||
        userPayload.password === undefined
      ) {
        delete userPayload.password;
      }
      await this.userUpdateByIdService.main(userPayload, {}, handlerMeta);
    }
    // #endregion

    return await this.findByIdService.main(payload.id, constraint, handlerMeta);
  }
}
