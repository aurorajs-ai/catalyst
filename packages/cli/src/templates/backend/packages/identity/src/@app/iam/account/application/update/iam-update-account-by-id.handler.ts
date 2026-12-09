/**
 * @aurora-catalyst-generated
 * @source blueprint/iam/account.module.yaml
 */
import {
  IamAccount,
  IamAccountTypeEnum,
  IamRole,
  IamTenant,
  IamUpdateAccountByIdInput,
  IamUpdateUserByIdInput,
} from '@api/graphql.js';
import { IamFindAccountByIdService } from '@app/iam/account/application/find/iam-find-account-by-id.service.js';
import { IamGetAccountsService } from '@app/iam/account/application/get/iam-get-accounts.service.js';
import { IamUpdateAccountByIdPayload } from '@app/iam/account/application/iam-account.payload-types.js';
import { IamUpdateAccountByIdService } from '@app/iam/account/application/update/iam-update-account-by-id.service.js';
import { IamAccountFieldSchema } from '@app/iam/account/domain/index.js';
import { IamGetRolesService } from '@app/iam/role/index.js';
import {
  AccountPermissions,
  iamAssertManagedRecordWritable,
  iamCreatePermissionsFromRoles,
  IamPermissions,
  iamResolveAccountAncestorTenants,
  iamResolveAccountTenants,
} from '@app/iam/shared/index.js';
import { IamGetTenantsService } from '@app/iam/tenant/index.js';
import { IamUpdateUserByIdService } from '@app/iam/user/index.js';
import {
  ApplySchema,
  Arr,
  EmitEvent,
  HandlerMeta,
  Obj,
  QueryStatement,
  type WhereClause,
} from '@aurorajs.dev/core-back';
import {
  IAM_ACCOUNT_SESSION_REVOKER,
  IIamAccountSessionRevoker,
} from '@bridges/iam/account-session/index.js';
import { IAM_CLIENT_READER, IIamClientReader } from '@bridges/iam/client/index.js';
import {
  ConflictException,
  HttpStatus,
  Inject,
  Injectable,
  NotFoundException,
} from '@nestjs/common';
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
    @Inject(IAM_ACCOUNT_SESSION_REVOKER)
    private readonly sessionRevoker: IIamAccountSessionRevoker,
  ) {}

  /**
   * @rule BR-IAM-ACCOUNT-012 — dApplicationCodes/dPermissions/dTenants/dAncestorTenants are readonly for clients.
   * @rule BR-IAM-ACCOUNT-015 — dTenants and dAncestorTenants are derived from the direct tenants.
   * @rule BR-IAM-ACCOUNT-023 — dAncestorTenants comes from the shared ancestor walk, never from the client.
   * @rule BR-IAM-ACCOUNT-014 — a record managed by another module refuses this write with a 409.
   * @rule BR-IAM-ACCOUNT-017 — the caller must hold the permissions of the roles being ADDED only.
   * @rule BR-IAM-ACCOUNT-018 — an account holding SUDO can only be updated by a caller holding SUDO.
   */
  @EmitEvent('iam.account.updated')
  @ApplySchema({ schema: IamAccountFieldSchema, operation: 'update' })
  async main(
    payload: IamUpdateAccountByIdInput,
    currentAccount: IamAccount,
    constraint?: QueryStatement,
    handlerMeta?: HandlerMeta,
  ): Promise<IamAccount> {
    // #region fetch existing account with user + tenants + roles relations
    // `tenants` (the pivot's direct membership, not the denormalized `dTenants` snapshot) is
    // needed by the tenant-scope guard below when the caller flips `hasAddChildTenants` without
    // resending `tenantIds` — the guard then has no other way to know the account's direct set.
    // `roles` (the pivot, not the `dPermissions` snapshot) tells the role guard which roles a
    // `roleIds` payload actually ADDS.
    const existing = await this.findByIdService.main(
      payload.id,
      { relations: { user: true, tenants: true, roles: true } } satisfies QueryStatement,
      handlerMeta,
    );

    if (!existing) {
      throw new NotFoundException(`IamAccount with id: ${payload.id}, not found`);
    }

    // A record managed by another module (T-201) refuses this write with a 409 — checked
    // before every other guard, so a managed record never reaches them.
    iamAssertManagedRecordWritable(existing, handlerMeta);

    // Only a SUDO caller may touch a SUDO account: otherwise anyone holding `iam.account.update`
    // could reset its password or email and log in with it (T-305). SUDO is read from the target's
    // LIVE roles, not its `dPermissions` snapshot: editing a role never recomputes the snapshot of
    // its accounts, and the roles are what the target's next token grants.
    const callerPermissions = (currentAccount?.dPermissions as { all?: string[] })?.all ?? [];
    const targetRoleIds = (existing.roles ?? [])
      .filter((role): role is IamRole => role !== null && role !== undefined)
      .map((role) => role.id);
    const targetRoles =
      targetRoleIds.length > 0
        ? await this.getRolesService.main(
            {
              where: { id: { in: targetRoleIds } },
              relations: { permissions: true },
            } satisfies QueryStatement,
            undefined,
            handlerMeta,
          )
        : [];
    const targetIsSudo = iamCreatePermissionsFromRoles(targetRoles).all.includes(
      IamPermissions.SUDO,
    );
    if (targetIsSudo && !callerPermissions.includes(IamPermissions.SUDO)) {
      throw new ConflictException({
        statusCode: 401,
        message: 'Insufficient permissions to update an account that holds SUDO',
        translation: 'iam.error.insufficientPermissions',
      });
    }
    // #endregion

    // #region type immutability (product decision: no conversion path — delete + recreate instead)
    if (payload.type !== undefined && payload.type !== existing.type) {
      throw new ConflictException({
        statusCode: HttpStatus.CONFLICT,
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
            statusCode: HttpStatus.CONFLICT,
            message: `The email ${payload.email} already exists`,
            translation: 'iam.error.uniqueEmail',
            placeholders: { email: payload.email },
          });
        }
        if (payload.code && collisions.some((c) => c.code === payload.code)) {
          throw new ConflictException({
            statusCode: HttpStatus.CONFLICT,
            message: `The code ${payload.code} already exists`,
            translation: 'iam.error.uniqueCode',
            placeholders: { code: payload.code },
          });
        }
        if (payload.username && collisions.some((c) => c.username === payload.username)) {
          throw new ConflictException({
            statusCode: HttpStatus.CONFLICT,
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
    // Permissions of the roles the payload ADDS — the only ones the escalation guard judges.
    let addedRolesPermissions: string[] = [];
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

      const existingRoleIds = new Set(
        (existing.roles ?? [])
          .filter((role): role is IamRole => role !== null && role !== undefined)
          .map((role) => role.id),
      );
      addedRolesPermissions = iamCreatePermissionsFromRoles(
        roles.filter((role) => !existingRoleIds.has(role.id)),
      ).all;
    }
    // #endregion

    // #region expand child tenants
    // `directTenantIds` are the DIRECT tenants — what gets written to the tenantAccount pivot.
    // `resolvedTenantIds` is the (possibly wider) set persisted to `dTenants`. Writing the
    // expanded set into the pivot itself would make every descendant look like a direct
    // membership: turning hasAddChildTenants off would never shrink it back, and a tenant moved
    // to another branch later would never be removed. See
    // iam-account-loader.adapter.ts, which reads `account.tenants` (the pivot) as the direct set
    // and `account.hasAddChildTenants` (the STORED flag, not any request's payload) to expand
    // from there — the same two inputs this handler must resolve against, and the reason both
    // fall back to the account's CURRENT stored value whenever a request omits one of them.
    // Resolving `dTenants` against a narrower payload-only flag (e.g. treating an omitted flag
    // as false while the stored flag is true) would let the GUARD below approve a scope the
    // loader re-expands wider at the account's next token issuance — a self-escalation path.
    const touchesTenantScope =
      Array.isArray(payload.tenantIds) || payload.hasAddChildTenants !== undefined;

    let directTenantIds: string[] | undefined;
    let resolvedTenantIds: string[] | undefined;
    let resolvedAncestorTenantIds: string[] | undefined;
    // Hoisted out of the `if` below (not re-declared inside it) so the escalation guard can also
    // see the account's CURRENT direct membership — the set an empty `tenantIds: []` would remove.
    const existingDirectTenantIds = (existing.tenants ?? [])
      .filter((tenant): tenant is IamTenant => tenant !== null && tenant !== undefined)
      .map((tenant) => tenant.id);
    if (touchesTenantScope) {
      if (Array.isArray(payload.tenantIds)) {
        directTenantIds = payload.tenantIds.filter((id): id is string => Boolean(id));
      }

      const effectiveDirectTenantIds = directTenantIds ?? existingDirectTenantIds;
      const effectiveHasAddChildTenants =
        payload.hasAddChildTenants ?? Boolean(existing.hasAddChildTenants);

      // One read serves both derivations; ancestors are needed whatever the flag.
      const tenants =
        effectiveDirectTenantIds.length > 0 ? await this.getTenantsService.main() : [];
      resolvedTenantIds = iamResolveAccountTenants(
        effectiveDirectTenantIds,
        tenants,
        effectiveHasAddChildTenants,
      );
      resolvedAncestorTenantIds = iamResolveAccountAncestorTenants(
        effectiveDirectTenantIds,
        tenants,
      );
    }
    // #endregion

    // #region escalation checks (role + tenant scope)
    // Judges only the roles being added: keeping or removing a role grants nothing, and the
    // account form always resends `roleIds`, so judging the final set would block every edit of
    // an account holding a role the caller cannot grant.
    if (computedPermissions) {
      if (
        !callerPermissions.includes(IamPermissions.SUDO) &&
        !Arr.contained(addedRolesPermissions, callerPermissions)
      ) {
        throw new ConflictException({
          statusCode: 401,
          message: 'Insufficient permissions to update account with these roles',
          translation: 'iam.error.insufficientPermissions',
        });
      }
    }

    // Fires only when the update actually touches tenant scope (tenantIds or
    // hasAddChildTenants present), mirroring the role guard firing only on a role change.
    // `resolvedTenantIds` (computed above, against the EFFECTIVE flag + direct ids) already IS
    // the requested scope — checking it here means the guard sees exactly what gets persisted to
    // `dTenants` and exactly what the loader will grant at the account's next token issuance.
    //
    // When `tenantIds` is explicitly present, the check must ALSO cover the account's CURRENT
    // direct tenants — the set an empty (or narrower) `tenantIds` would REMOVE. Without this,
    // `tenantIds: []` resolves to an empty requested scope, `Arr.contained([], callerTenants)` is
    // vacuously true for ANY caller (including one with no tenants at all), and the repository's
    // update hook then deletes every membership row of the target account. The requested scope
    // alone is not enough here — unlike the create handler, an update can also REMOVE tenants the
    // caller never needed to hold to grant them in the first place.
    if (touchesTenantScope) {
      const callerTenants = (currentAccount?.dTenants as string[]) ?? [];
      const requiredScope = Array.isArray(payload.tenantIds)
        ? [...new Set([...(resolvedTenantIds ?? []), ...existingDirectTenantIds])]
        : (resolvedTenantIds ?? []);

      if (
        !callerPermissions.includes(IamPermissions.SUDO) &&
        !Arr.contained(requiredScope, callerTenants)
      ) {
        throw new ConflictException({
          statusCode: 401,
          message: 'Insufficient permissions to update account with these tenants',
          translation: 'iam.error.insufficientTenantScope',
        });
      }
    }

    // A caller may grant hasAddChildTenants=true only if their OWN account already carries it (or
    // holds SUDO) — see the identical guard on IamCreateAccountHandler for the full reasoning.
    // Only an explicit `true` in the payload widens; turning it off (or leaving it untouched) is
    // never a widening and stays unrestricted.
    if (
      payload.hasAddChildTenants === true &&
      !callerPermissions.includes(IamPermissions.SUDO) &&
      !currentAccount?.hasAddChildTenants
    ) {
      throw new ConflictException({
        statusCode: 401,
        message: 'Insufficient permissions to grant hasAddChildTenants on this account',
        translation: 'iam.error.insufficientHasAddChildTenantsScope',
      });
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
    if (directTenantIds !== undefined) {
      enrichedPayload.tenantIds = directTenantIds;
    }
    if (resolvedTenantIds !== undefined) {
      enrichedPayload.dTenants = resolvedTenantIds;
    }
    if (resolvedAncestorTenantIds !== undefined) {
      enrichedPayload.dAncestorTenants = resolvedAncestorTenantIds;
    }

    // HR-PERSISTENCE-001: compute this delta with Obj.diffAtomic, never Obj.diff.
    // Obj.diff recurses into arrays/objects and would emit only the changed
    // fragment, which then overwrites the whole column on persist (silent
    // data loss, reproduced twice in production) — see
    // blueprint/harness-rules/persistence-integrity.md.
    const dataToUpdate = Obj.diffAtomic(enrichedPayload, existing);

    await this.updateByIdService.main({ ...dataToUpdate, id: payload.id }, constraint, handlerMeta);

    // Deactivation ends every session of the account. Synchronous, not via `iam.account.updated`:
    // that subscriber is fire-and-forget, so a failure there would leave tokens alive silently.
    // Not transactional with the write above (ports are per call): if the revocation throws, the
    // request fails with the account already deactivated and the caller retries.
    let revokeSessions = existing.isActive && payload.isActive === false;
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
      // A password change ends every session of the account (same reasoning as above).
      revokeSessions ||= userPayload.password !== undefined;
      await this.userUpdateByIdService.main(userPayload, {}, handlerMeta);
    }
    // #endregion

    if (revokeSessions) {
      await this.sessionRevoker.revokeAllForAccounts([payload.id]);
    }

    return await this.findByIdService.main(payload.id, constraint, handlerMeta);
  }
}
