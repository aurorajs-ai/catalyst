/**
 * @aurora-catalyst-generated
 * @source blueprint/iam/account.module.yaml
 */
import {
  IamAccount,
  IamAccountTypeEnum,
  IamCreateAccountInput,
  IamCreateUserInput,
} from '@api/graphql.js';
import { IamCreateAccountService } from '@app/iam/account/application/create/iam-create-account.service.js';
import { IamFindAccountByIdService } from '@app/iam/account/application/find/iam-find-account-by-id.service.js';
import { IamGetAccountsService } from '@app/iam/account/application/get/iam-get-accounts.service.js';
import { IamCreateAccountPayload } from '@app/iam/account/application/iam-account.payload-types.js';
import { IamAccountFieldSchema } from '@app/iam/account/domain/index.js';
import { IamGetRolesService } from '@app/iam/role/index.js';
import {
  iamCallerManagedBy,
  iamCreatePermissionsFromRoles,
  IamPermissions,
  iamResolveAccountAncestorTenants,
  iamResolveAccountTenants,
} from '@app/iam/shared/index.js';
import { IamGetTenantsService } from '@app/iam/tenant/index.js';
import { IamCreateUserService } from '@app/iam/user/index.js';
import {
  ApplySchema,
  Arr,
  EmitEvent,
  HandlerMeta,
  QueryStatement,
  uuid,
  type WhereClause,
} from '@aurorajs.dev/core-back';
import { IAM_CLIENT_READER, IIamClientReader } from '@bridges/iam/client/index.js';
import {
  BadRequestException,
  ConflictException,
  HttpStatus,
  Inject,
  Injectable,
} from '@nestjs/common';
import { EventEmitter2 } from '@nestjs/event-emitter';

@Injectable()
export class IamCreateAccountHandler {
  constructor(
    private readonly eventEmitter: EventEmitter2,
    private readonly createService: IamCreateAccountService,
    private readonly findByIdService: IamFindAccountByIdService,
    private readonly getAccountsService: IamGetAccountsService,
    private readonly getRolesService: IamGetRolesService,
    private readonly getTenantsService: IamGetTenantsService,
    @Inject(IAM_CLIENT_READER)
    private readonly clientReader: IIamClientReader,
    private readonly userCreateService: IamCreateUserService,
  ) {}

  /**
   * @rule BR-IAM-ACCOUNT-012 — dApplicationCodes/dPermissions/dTenants/dAncestorTenants are readonly for clients.
   * @rule BR-IAM-ACCOUNT-015 — dTenants and dAncestorTenants are derived from the direct tenants.
   * @rule BR-IAM-ACCOUNT-023 — dAncestorTenants comes from the shared ancestor walk, never from the client.
   * @rule BR-IAM-ACCOUNT-014 — managedBy is written from meta.managedBy (or null), never from the client.
   */
  @EmitEvent('iam.account.created')
  @ApplySchema({ schema: IamAccountFieldSchema, operation: 'create' })
  async main(
    payload: IamCreateAccountInput,
    currentAccount: IamAccount,
    handlerMeta?: HandlerMeta,
  ): Promise<IamAccount> {
    // #region pre-validate USER block
    if (payload.type === IamAccountTypeEnum.USER && !payload.user) {
      throw new BadRequestException({
        statusCode: HttpStatus.BAD_REQUEST,
        message: 'User block is required for accounts of type USER',
        translation: 'iam.error.userBlockRequired',
      });
    }
    // #endregion

    // #region uniqueness validation
    const orClauses: WhereClause[] = [{ username: { eq: payload.username } }];
    if (payload.email) orClauses.push({ email: { eq: payload.email } });
    if (payload.code) orClauses.push({ code: { eq: payload.code } });

    const existingAccounts = await this.getAccountsService.main({
      where: { or: orClauses },
    });

    if (existingAccounts.length > 0) {
      if (payload.email && existingAccounts.some((existing) => existing.email === payload.email)) {
        throw new ConflictException({
          statusCode: HttpStatus.CONFLICT,
          message: `The email ${payload.email} already exists`,
          translation: 'iam.error.uniqueEmail',
          placeholders: { email: payload.email },
        });
      }
      if (payload.code && existingAccounts.some((existing) => existing.code === payload.code)) {
        throw new ConflictException({
          statusCode: HttpStatus.CONFLICT,
          message: `The code ${payload.code} already exists`,
          translation: 'iam.error.uniqueCode',
          placeholders: { code: payload.code },
        });
      }
      if (existingAccounts.some((existing) => existing.username === payload.username)) {
        throw new ConflictException({
          statusCode: HttpStatus.CONFLICT,
          message: `The username ${payload.username} already exists`,
          translation: 'iam.error.uniqueUsername',
          placeholders: { username: payload.username },
        });
      }
    }
    // #endregion

    // #region fetch related entities
    const clientPortResult = await this.clientReader.findByIdWithApplications(payload.clientId);

    const roleIds = (payload.roleIds ?? []).filter((id): id is string => Boolean(id));
    const roles =
      roleIds.length > 0
        ? await this.getRolesService.main({
            where: { id: { in: roleIds } },
            relations: { permissions: true },
          } satisfies QueryStatement)
        : [];
    // #endregion

    // #region compute derived fields
    const computedPermissions = iamCreatePermissionsFromRoles(roles);
    const computedApplicationCodes = clientPortResult.applicationCodes;
    // #endregion

    // #region expand child tenants
    // `incomingTenantIds` are the DIRECT tenants — what gets written to the tenantAccount
    // pivot. `resolvedTenantIds` is the (possibly wider) set the loader's own dTenants refresh
    // would compute from that pivot — see iam-account-loader.adapter.ts, which reads
    // `account.tenants` (the pivot) as the direct set and expands from there. Persisting the
    // expanded set into the pivot itself would make every descendant look like a direct
    // membership: turning hasAddChildTenants off would never shrink it back, and a tenant moved
    // to another branch later would never be removed.
    const incomingTenantIds = (payload.tenantIds ?? []).filter((id): id is string => Boolean(id));
    // The tenant rows serve both derivations (descendants for `dTenants`, ancestors for
    // `dAncestorTenants`), so they are read whenever there is a direct tenant, whatever the flag.
    const tenants = incomingTenantIds.length > 0 ? await this.getTenantsService.main() : [];
    const resolvedTenantIds = iamResolveAccountTenants(
      incomingTenantIds,
      tenants,
      Boolean(payload.hasAddChildTenants),
    );
    const resolvedAncestorTenantIds = iamResolveAccountAncestorTenants(incomingTenantIds, tenants);
    // #endregion

    // #region escalation checks (role + tenant scope)
    const callerPermissions = (currentAccount?.dPermissions as { all?: string[] })?.all ?? [];
    if (
      !callerPermissions.includes(IamPermissions.SUDO) &&
      !Arr.contained(computedPermissions.all, callerPermissions)
    ) {
      throw new ConflictException({
        statusCode: 401,
        message: 'Insufficient permissions to create account with these roles',
        translation: 'iam.error.insufficientPermissions',
      });
    }

    // Compared against the RESOLVED (expanded) set, not the raw incoming ids: hasAddChildTenants
    // lets a caller reach descendants of a tenant they hold without naming them, so the check
    // must see the same expanded scope the account is about to receive.
    const callerTenants = (currentAccount?.dTenants as string[]) ?? [];
    if (
      !callerPermissions.includes(IamPermissions.SUDO) &&
      !Arr.contained(resolvedTenantIds, callerTenants)
    ) {
      throw new ConflictException({
        statusCode: 401,
        message: 'Insufficient permissions to create account with these tenants',
        translation: 'iam.error.insufficientTenantScope',
      });
    }

    // A caller may grant hasAddChildTenants=true only if their OWN account already carries it (or
    // holds SUDO): the tenant guard above only checks the tenant IDS being assigned, never
    // whether the CALLER's own scope also auto-expands to descendants. Without this, a caller
    // whose flag is off could flip it on for an account over a tenant it holds — that account
    // (and whoever controls its password) then gains every future child of that tenant, a scope
    // the caller itself never held.
    if (
      payload.hasAddChildTenants &&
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

    // #region create account
    // dApplicationCodes / dPermissions / dTenants are derived OUTPUT columns, readonly in the
    // field schema — a client-supplied value is rejected by @ApplySchema before main() runs.
    // The public IamCreateAccountInput type does not declare them, so the handler assigns the
    // server-computed values on IamCreateAccountPayload, the internal type that keeps them
    // assignable for this write. See
    // openspec/changes/archive/*-reject-client-supplied-derived-account-columns/design.md D2/D3.
    const operationId = uuid();
    const enrichedPayload: IamCreateAccountPayload = {
      ...payload,
      tenantIds: incomingTenantIds,
      dApplicationCodes: computedApplicationCodes,
      dPermissions: computedPermissions,
      dTenants: resolvedTenantIds,
      dAncestorTenants: resolvedAncestorTenantIds,
      managedBy: iamCallerManagedBy(handlerMeta) ?? null,
    };

    const accountHandlerMeta: HandlerMeta = {
      ...handlerMeta,
      repositoryOptions: {
        ...handlerMeta?.repositoryOptions,
        auditing: {
          ...handlerMeta?.repositoryOptions?.auditing,
          operationId,
          operationSort: 1,
        },
      },
    };

    await this.createService.main(enrichedPayload, accountHandlerMeta);
    // #endregion

    // #region create user (if USER)
    if (payload.type === IamAccountTypeEnum.USER && payload.user) {
      const userPayload: IamCreateUserInput = {
        id: payload.user.id ?? uuid(),
        accountId: payload.user.accountId ?? payload.id,
        name: payload.user.name,
        surname: payload.user.surname,
        avatar: payload.user.avatar,
        mobile: payload.user.mobile,
        langId: payload.user.langId,
        password: payload.user.password,
        rememberToken: null,
        meta: null,
      };
      const userHandlerMeta: HandlerMeta = {
        ...handlerMeta,
        repositoryOptions: {
          ...handlerMeta?.repositoryOptions,
          auditing: {
            ...handlerMeta?.repositoryOptions?.auditing,
            operationId,
            operationSort: 2,
          },
        },
      };
      await this.userCreateService.main(userPayload, userHandlerMeta);
    }
    // #endregion

    return await this.findByIdService.main(payload.id, {}, handlerMeta);
  }
}
