/**
 * Orchestrates the IAM identity lifecycle that follows `business-partner-portal`
 * (BPP) CRUD operations (design D2, "opción B" — dedicated service, not inline
 * handler logic). The 6 generated CRUD handlers of `business-partner` and
 * `partner-contact` (group 3 of this change) each invoke the method that maps
 * to their operation, inside their own Drizzle transaction, threading
 * `repositoryOptions` so every write here joins that same transaction.
 *
 * Placement: `@app/business-partner-portal/shared/services/` — this service is
 * consumed by TWO aggregate modules of the SAME bounded context
 * (`business-partner` AND `partner-contact`), so it belongs at the BC-level
 * `shared/` tier per `catalyst-project-structure`'s scope decision tree
 * (mirrors `@app/o-auth/shared/services/token-retention.service.ts`), not
 * inside either aggregate's own `application/` folder.
 *
 * Cross-BC dependencies are consumed EXCLUSIVELY via `@bridges/iam/*` ports
 * (HR-BRIDGES-001): `IIamTenantWriter` (tenant lifecycle, D4), and
 * `IIamAccountProvisioner` (account+user lifecycle, D5/D6). `ACCOUNT_LOADER`
 * (from `@aurora/modules`, already globally wired via `BridgesModule`) resolves
 * the `IamUser.id` behind an `IamAccount.id` for leaf-first deprovisioning —
 * `IIamAccountProvisioner.deprovision` requires the caller to supply BOTH ids
 * (see its port docstring) and `partner-contact` only stores `accountId`.
 * `BusinessPartnerPortalGetPartnerContactsService` is plain intra-BC DI (same
 * BC as this service — NOT a cross-BC port).
 *
 * ── Resolved design note (business-partner "name") ──────────────────────────
 * Design D4 / the spec assume `business-partner` has a `name` field to seed the
 * child tenant's `name`. The GENERATED schema (source of truth) has NO such
 * field — see `cliter/business-partner-portal/business-partner.aurora.yaml`
 * (fields: id, tenantId, rowId, externalId, type, tin, email, website, phone*,
 * contacts, paymentCollectionModes, meta, timestamps). `CONTEXT.md`'s index
 * table claims a `name` field exists (line ~317); that is DOCUMENTATION DRIFT,
 * not the executable truth. RESOLVED by group 3 (task 3.1): the create/update
 * mutations carry a nested `tenant: {id, name, code, isActive}` group via a
 * hand-authored `extend input` GraphQL fragment
 * (business-partner-portal-business-partner-tenant.graphql) — no schema
 * change to `business-partner` itself. `provisionTenantForBusinessPartnerCreate`
 * and `syncTenantForBusinessPartnerUpdate` accept that full group (not a bare
 * name string) as the canonical `BusinessPartnerPortalBusinessPartnerTenantGroupInput`
 * type from `@api/graphql`.
 *
 * ── currentAccount (permission-escalation) ───────────────────────────────────
 * `IIamAccountProvisioner.provision` requires the CALLER's `IamAccount` to
 * satisfy `IamCreateAccountHandler`'s escalation guard (compares the computed
 * `dPermissions` against `currentAccount.dPermissions.all`). This service does
 * not resolve "who is the caller" itself — group 3's handler threads the
 * authenticated admin's account (via `@CurrentAccount()`) through to the
 * methods that need it. The admin performing the BPP operation must hold the
 * contact-role permissions, or the guard legitimately rejects.
 */
import {
  BusinessPartnerPortalBusinessPartnerTenantGroupInput,
  BusinessPartnerPortalCreateBusinessPartnerInput,
  BusinessPartnerPortalCreatePartnerContactInput,
  BusinessPartnerPortalPartnerContact,
  BusinessPartnerPortalUpdatePartnerContactByIdInput,
  IamAccount,
  IamAccountTypeEnum,
  IamTenant,
} from '@api/graphql';
import { BusinessPartnerPortalGetPartnerContactsService } from '@app/business-partner-portal/partner-contact';
// Deep import (NOT the '@aurora/modules' barrel): the barrel transitively loads
// the authentication module's jwks-rsa/jose ESM chain, which ts-jest cannot
// parse (mirrors @app/o-auth/flows/.../o-auth-create-token-password.service.ts).
import { ACCOUNT_LOADER, type IAccountLoader } from '@aurora/modules/authentication/domain/ports';
import type { RepositoryOptions } from '@aurorajs.dev/core-back';
import { IAM_ACCOUNT_PROVISIONER, type IIamAccountProvisioner } from '@bridges/iam/account';
import { IAM_TENANT_WRITER, type IIamTenantWriter } from '@bridges/iam/tenant';
import { TOOLS_KEY_VALUE_CONFIG, type IToolsKeyValueConfig } from '@bridges/tools/key-value';
import {
  BadRequestException,
  ConflictException,
  Inject,
  Injectable,
  InternalServerErrorException,
} from '@nestjs/common';
import { randomUUID } from 'node:crypto';

/**
 * Config keys mirroring `BusinessPartnerKeysEnum`
 * (`@api/business-partner-portal/shared/types`). Declared locally rather than
 * imported: `@app/business-partner-portal/business-partner-portal.seed.ts`
 * already imports that enum from `@api/...` (an established precedent in this
 * BC), but this service sits at the shared/orchestration tier and keeping its
 * config-key literals local avoids depending on the enum's exact export path
 * for a plain set of 3 string constants. Values MUST match
 * `BusinessPartnerKeysEnum` verbatim — they are seeded together in
 * `business-partner-portal.seed.ts`.
 */
const BPP_PARENT_TENANT_ID_KEY = 'BUSINESS_PARTNER_PORTAL_PARENT_TENANT_ID';
const BPP_CONTACT_ROLE_ID_KEY = 'BUSINESS_PARTNER_PORTAL_CONTACT_ROLE_ID';
const BPP_OAUTH_CLIENT_ID_KEY = 'BUSINESS_PARTNER_PORTAL_OAUTH_CLIENT_ID';

/** Minimal shape `provisionContactAccount` needs from a partner-contact. */
interface ProvisionableContact {
  firstName?: string | null;
  lastName?: string | null;
  email?: string | null;
}

@Injectable()
export class BusinessPartnerPortalIamProvisioningService {
  constructor(
    @Inject(IAM_TENANT_WRITER)
    private readonly tenantWriter: IIamTenantWriter,
    @Inject(IAM_ACCOUNT_PROVISIONER)
    private readonly accountProvisioner: IIamAccountProvisioner,
    @Inject(TOOLS_KEY_VALUE_CONFIG)
    private readonly keyValueConfig: IToolsKeyValueConfig,
    @Inject(ACCOUNT_LOADER)
    private readonly accountLoader: IAccountLoader,
    private readonly getPartnerContactsService: BusinessPartnerPortalGetPartnerContactsService,
  ) {}

  // ── business-partner: tenant lifecycle (D4) ─────────────────────────────

  /**
   * Creates the child `IamTenant` from the nested `tenant` group (group 3,
   * design D4 — `{id, name, code, isActive}`, task 3.1's custom-input extend)
   * and sets `payload.tenantId` to `tenant.id` — MUST run BEFORE the partner
   * itself is persisted (D4), inside the same transaction
   * (`options.transaction`) so a failure here rolls back the whole create.
   *
   * `tenant.id` is CLIENT-supplied (the frontend generates it, mirroring
   * legacy — design D4), NOT server-generated: the tenant and the partner
   * must reference the SAME id the caller already committed to in its form
   * state, so this method never calls `randomUUID()` for it.
   */
  async provisionTenantForBusinessPartnerCreate(
    payload: BusinessPartnerPortalCreateBusinessPartnerInput,
    tenant: BusinessPartnerPortalBusinessPartnerTenantGroupInput,
    options: RepositoryOptions,
  ): Promise<void> {
    const parentTenantId = await this.resolveRequiredConfig(BPP_PARENT_TENANT_ID_KEY);

    await this.tenantWriter.create(
      {
        id: tenant.id,
        parentId: parentTenantId,
        name: tenant.name,
        code: tenant.code ?? undefined,
        isActive: tenant.isActive ?? true,
      },
      options,
    );

    payload.tenantId = tenant.id;
  }

  /**
   * Syncs `name`/`code`/`isActive` on the child tenant when the incoming
   * tenant group differs from the previous one in ANY of those three fields
   * (spec: "el sistema SHALL sincronizar... name/code/isActive"). No-op when
   * `newTenant` is absent (tenant group not part of the update payload) or
   * when all three fields already match — avoids a redundant write.
   *
   * Follow-up to the initial group-3 pass, which only wired `name` because
   * `IIamTenantWriter` originally exposed just `updateName`; the port was
   * widened to a generic `update(id, {name,code,isActive}, options)` once
   * this gap was confirmed (not scope creep — the spec's literal text always
   * covered all three).
   */
  async syncTenantForBusinessPartnerUpdate(
    tenantId: string,
    previousTenant: Pick<IamTenant, 'name' | 'code' | 'isActive'>,
    newTenant: BusinessPartnerPortalBusinessPartnerTenantGroupInput | undefined,
    options: RepositoryOptions,
  ): Promise<void> {
    if (newTenant === undefined) return;

    const nameChanged = newTenant.name !== previousTenant.name;
    const codeChanged = (newTenant.code ?? undefined) !== (previousTenant.code ?? undefined);
    const isActiveChanged = (newTenant.isActive ?? true) !== (previousTenant.isActive ?? true);

    if (!nameChanged && !codeChanged && !isActiveChanged) return;

    await this.tenantWriter.update(
      tenantId,
      { name: newTenant.name, code: newTenant.code, isActive: newTenant.isActive },
      options,
    );
  }

  /**
   * Deprovisions every contact account of the partner (leaf-first: user then
   * account, per contact), THEN deletes the tenant — in that order, so the FK
   * from `IamUser`/`IamAccount`/tenant-membership never gets violated.
   */
  async deprovisionForBusinessPartnerDelete(
    businessPartnerId: string,
    tenantId: string,
    options: RepositoryOptions,
  ): Promise<void> {
    const contacts = await this.getPartnerContactsService.main(
      { where: { businessPartnerId: { eq: businessPartnerId } } },
      undefined,
      { repositoryOptions: options },
    );

    for (const contact of contacts) {
      if (contact?.accountId) {
        await this.deprovisionContactAccount(contact.accountId, options);
      }
    }

    await this.tenantWriter.deleteById(tenantId, options);
  }

  // ── partner-contact: account lifecycle (D5/D6) ──────────────────────────

  /**
   * Provisions `IamAccount` + `IamUser` when `payload.isUser === true`. No-op
   * otherwise. Sets `payload.accountId` to the new account id.
   */
  async provisionAccountForPartnerContactCreate(
    payload: BusinessPartnerPortalCreatePartnerContactInput,
    partnerTenantId: string,
    password: string | undefined,
    currentAccount: IamAccount,
    options: RepositoryOptions,
  ): Promise<void> {
    if (!payload.isUser) return;

    const accountId = await this.provisionContactAccount(
      payload,
      partnerTenantId,
      password,
      currentAccount,
      options,
    );
    payload.accountId = accountId;
  }

  /**
   * Diffs `payload.isUser` against `previousContact.isUser` (D6):
   * - `false → true`: provisions a new account (requires `password`).
   * - `true → false`: deprovisions the existing account, clears `accountId`.
   * - `true → true`: no-op — already provisioned, never duplicated.
   * - `false → false`: no-op.
   */
  async syncAccountForPartnerContactUpdate(
    payload: BusinessPartnerPortalUpdatePartnerContactByIdInput,
    previousContact: BusinessPartnerPortalPartnerContact,
    partnerTenantId: string,
    password: string | undefined,
    currentAccount: IamAccount,
    options: RepositoryOptions,
  ): Promise<void> {
    const wasUser = Boolean(previousContact.isUser);
    const willBeUser = payload.isUser ?? wasUser;

    if (!wasUser && willBeUser) {
      const contactData: ProvisionableContact = {
        firstName: payload.firstName ?? previousContact.firstName,
        lastName: payload.lastName ?? previousContact.lastName,
        email: payload.email ?? previousContact.email,
      };
      const accountId = await this.provisionContactAccount(
        contactData,
        partnerTenantId,
        password,
        currentAccount,
        options,
      );
      payload.accountId = accountId;
      return;
    }

    if (wasUser && !willBeUser) {
      if (previousContact.accountId) {
        await this.deprovisionContactAccount(previousContact.accountId, options);
      }
      payload.accountId = null;
      return;
    }

    // true → true or false → false: idempotent no-op (D6 — "no duplicar").
  }

  /** Deprovisions the contact's account (if any) — called on partner-contact delete. */
  async deprovisionAccountForPartnerContactDelete(
    partnerContact: Pick<BusinessPartnerPortalPartnerContact, 'accountId'>,
    options: RepositoryOptions,
  ): Promise<void> {
    if (!partnerContact.accountId) return;

    await this.deprovisionContactAccount(partnerContact.accountId, options);
  }

  // ── partner-contact: isPrincipal uniqueness (D7) ────────────────────────

  /**
   * Rejects (ConflictException) when another contact of the SAME partner is
   * already `isPrincipal = true`. No-op when `isPrincipal` is not being set to
   * `true`. `excludeContactId` lets an update exclude the contact being edited
   * from the conflict check (editing an existing principal must not conflict
   * with itself).
   */
  async assertPrincipalUniqueness(
    businessPartnerId: string,
    isPrincipal: boolean | undefined,
    excludeContactId: string | undefined,
    options: RepositoryOptions,
  ): Promise<void> {
    if (!isPrincipal) return;

    const andClauses: Record<string, unknown>[] = [
      { businessPartnerId: { eq: businessPartnerId } },
      { isPrincipal: { eq: true } },
    ];
    if (excludeContactId) {
      andClauses.push({ id: { ne: excludeContactId } });
    }

    const conflicting = await this.getPartnerContactsService.main(
      { where: { and: andClauses } },
      undefined,
      { repositoryOptions: options },
    );

    if (conflicting.length > 0) {
      throw new ConflictException({
        message: `Business partner ${businessPartnerId} already has a principal contact`,
        translation: 'businessPartnerPortal.error.duplicatePrincipalContact',
        placeholders: { businessPartnerId },
      });
    }
  }

  // ── private helpers ──────────────────────────────────────────────────────

  /**
   * Shared provisioning body for both create and update (false→true) paths.
   * Returns the new account id — the caller decides where to store it.
   */
  private async provisionContactAccount(
    contact: ProvisionableContact,
    partnerTenantId: string,
    password: string | undefined,
    currentAccount: IamAccount,
    options: RepositoryOptions,
  ): Promise<string> {
    if (!password) {
      throw new BadRequestException({
        message: 'A password is required to grant portal access (isUser = true) to this contact',
        translation: 'businessPartnerPortal.error.passwordRequiredForAccess',
      });
    }

    const [roleId, clientId] = await Promise.all([
      this.resolveRequiredConfig(BPP_CONTACT_ROLE_ID_KEY),
      this.resolveRequiredConfig(BPP_OAUTH_CLIENT_ID_KEY),
    ]);

    const accountId = randomUUID();
    const userId = randomUUID();

    const account = await this.accountProvisioner.provision(
      {
        id: accountId,
        type: IamAccountTypeEnum.USER,
        username: contact.email ?? undefined,
        email: contact.email ?? undefined,
        isActive: true,
        clientId,
        // Placeholders — IamCreateAccountHandler recomputes these from
        // roleIds/tenantIds/clientId internally; the input type requires them
        // non-nullable (mirrors @bridges/iam/account adapter spec fixtures).
        dApplicationCodes: [],
        dPermissions: {},
        dTenants: [],
        roleIds: [roleId],
        tenantIds: [partnerTenantId],
        user: {
          id: userId,
          accountId,
          name: contact.firstName ?? '',
          surname: contact.lastName ?? undefined,
          password,
          isTwoFactorAuthenticationEnabled: false,
        },
      },
      currentAccount,
      options,
    );

    return account.id;
  }

  /** Resolves the userId behind an accountId, then deprovisions leaf-first. */
  private async deprovisionContactAccount(
    accountId: string,
    options: RepositoryOptions,
  ): Promise<void> {
    const account = await this.accountLoader.loadById(accountId);
    const userId = account?.user?.id;

    if (!userId) {
      throw new ConflictException({
        message: `IamAccount ${accountId} has no associated IamUser; cannot deprovision safely`,
        translation: 'businessPartnerPortal.error.missingUserForAccount',
        placeholders: { accountId },
      });
    }

    await this.accountProvisioner.deprovision(accountId, userId, options);
  }

  private async resolveRequiredConfig(key: string): Promise<string> {
    const value = await this.keyValueConfig.getKeyValue(key);

    if (typeof value !== 'string' || value.length === 0) {
      throw new InternalServerErrorException({
        message: `Business Partner Portal config key "${key}" is not set. Set it via tools/key-value before provisioning.`,
        translation: 'businessPartnerPortal.error.missingConfigKey',
        placeholders: { key },
      });
    }

    return value;
  }
}
