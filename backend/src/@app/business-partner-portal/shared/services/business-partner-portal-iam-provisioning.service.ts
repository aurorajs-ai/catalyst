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
 *
 * ── Security-gate follow-up (F1/F2/F3) ───────────────────────────────────────
 * A fresh-context security review found three trust-boundary gaps in the
 * initial group-3 pass, all closed here:
 *   F1 — `accountId` is a client-settable persisted column on `partner-contact`.
 *     This service now OWNS it unconditionally on every create/update (never
 *     trusts the payload), and `deprovisionContactAccount` verifies an
 *     account's `clientId` against the resolved OAuth client BEFORE ever
 *     deprovisioning it — refusing to delete an account this BC did not
 *     provision (e.g. a client-controlled `accountId` pointing at a
 *     super-admin's account).
 *   F2 — `tenantId` is forced from the parent business partner (resolved via
 *     `BusinessPartnerPortalDrizzleBusinessPartnerRepository.findById`, never
 *     trusted from the payload) before any account provisioning, and
 *     `deprovisionForBusinessPartnerDelete` verifies the tenant's `parentId`
 *     against the resolved BPP parent tenant BEFORE ever deleting it —
 *     refusing to delete a tenant that isn't actually this partner's
 *     BPP-provisioned child. `splitBusinessPartnerUpdatePayload` additionally
 *     strips `tenantId` from a business-partner UPDATE payload (bound to the
 *     provisioned child tenant, never client-editable via this mutation).
 *   F3 — `stripPasswordFromPartnerContactPayload` removes the transient
 *     `password` field before it ever reaches Obj.diff / a persistence
 *     service call, instead of relying on the write layer to silently ignore
 *     an unknown key.
 */
import {
  BusinessPartnerPortalBusinessPartnerTenantGroupInput,
  BusinessPartnerPortalCreateBusinessPartnerInput,
  BusinessPartnerPortalCreatePartnerContactInput,
  BusinessPartnerPortalPartnerContact,
  BusinessPartnerPortalUpdateBusinessPartnerByIdInput,
  BusinessPartnerPortalUpdatePartnerContactByIdInput,
  IamAccount,
  IamAccountTypeEnum,
  IamTenant,
} from '@api/graphql.js';
// Deep import of the REPOSITORY (not BusinessPartnerPortalFindBusinessPartnerByIdService,
// and NOT the '@app/business-partner-portal/business-partner' barrel): that
// barrel's own handlers import BusinessPartnerPortalIamProvisioningService FROM
// the '@app/business-partner-portal/shared' barrel (this file's own barrel) —
// a self-referencing cycle identical to the one documented on
// HubCreateAppHandler's service imports. Deep-importing the FIND-BY-ID SERVICE
// still froze `undefined` at real AppModule boot (surfaced by the e2e suite,
// NOT by mocked unit tests) because that generated service ITSELF imports its
// repository type from the SAME barrel, and `@Injectable()`'s decorator
// metadata captures constructor PARAMETER TYPES eagerly at class-definition
// time — the cycle re-entered before the barrel finished. The REPOSITORY
// class has no such barrel-sourced constructor param (`businessPartnerPortalBusinessPartnerTable`
// is only read LAZILY inside its constructor BODY, not as a DI type), so
// injecting it directly (and calling `.findById()` ourselves, mirroring what
// the generated service's `main()` does) sidesteps the cycle entirely.
// Confirmed via business-partner-portal-iam-provisioning.e2e-spec.ts Scenario 7.
import { BusinessPartnerPortalDrizzleBusinessPartnerRepository } from '@app/business-partner-portal/business-partner/infrastructure/drizzle/business-partner-portal-drizzle-business-partner.repository.js';
// Deep import, NOT the '@app/business-partner-portal/partner-contact' barrel: that
// barrel's own create/update/delete handlers deep-import
// BusinessPartnerPortalIamProvisioningService (this file) — the same
// self-referencing cycle as the business-partner case above. Entering the
// barrel from here leaves this class `undefined` in those handlers'
// constructor metadata at real AppModule boot.
import { BusinessPartnerPortalGetPartnerContactsService } from '@app/business-partner-portal/partner-contact/application/get/business-partner-portal-get-partner-contacts.service.js';
// Sub-barrel import, not the '@aurora/modules' root barrel: the root barrel evaluates
// AuthenticationModule, which HR-MODGRAPH-001 requires stay a leaf. `domain/ports` is
// contracts-only (interfaces + Symbol tokens, zero side-effects).
import {
  ACCOUNT_LOADER,
  type IAccountLoader,
} from '@aurora/modules/authentication/domain/ports/index.js';
import { TenantScopeViolationError, type RepositoryOptions } from '@aurorajs.dev/core-back';
import {
  IAM_ACCOUNT_PROVISIONER,
  type IIamAccountProvisioner,
} from '@bridges/iam/account/index.js';
import { IAM_TENANT_WRITER, type IIamTenantWriter } from '@bridges/iam/tenant/index.js';
import {
  TOOLS_KEY_VALUE_CONFIG,
  type IToolsKeyValueConfig,
} from '@bridges/tools/key-value/index.js';
import {
  BadRequestException,
  ConflictException,
  Inject,
  Injectable,
  InternalServerErrorException,
  NotFoundException,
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

/**
 * The portal's own managing-module identity (T-201, design D6). Passed on every write this
 * service makes through `IIamTenantWriter`/`IIamAccountProvisioner` so IAM records `managedBy`
 * on the rows this portal provisions — IAM itself never hardcodes this literal; only its
 * consumer (here) does.
 */
const BPP_MANAGED_BY = 'business-partner-portal';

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
    private readonly businessPartnerRepository: BusinessPartnerPortalDrizzleBusinessPartnerRepository,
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
        // A blank code (the form sends '' for "no code") MUST become undefined →
        // NULL: the tenant `code` column is UNIQUE, and while Postgres lets many
        // NULLs coexist, a second '' would violate `code_key`. `?? undefined`
        // alone did NOT catch '' (only null/undefined), so blank codes collided.
        code: tenant.code?.trim() || undefined,
        isActive: tenant.isActive ?? true,
      },
      options,
      BPP_MANAGED_BY,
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

    // Twin of the create-path normalization: a blank code ('' or whitespace)
    // means "no code" and MUST become null. On UPDATE this has to be null (not
    // undefined): undefined is "no change" to Obj.diff, so it would never CLEAR
    // an existing code. Normalizing BOTH sides of the diff also avoids a
    // spurious write (and a redundant iam.tenant.updated event) when the code
    // merely goes null → '' with nothing else changed. Storing null instead of
    // '' is what keeps blank codes off the UNIQUE code_key index.
    const normalizedCode = newTenant.code?.trim() || null;
    const nameChanged = newTenant.name !== previousTenant.name;
    const codeChanged = normalizedCode !== (previousTenant.code?.trim() || null);
    const isActiveChanged = (newTenant.isActive ?? true) !== (previousTenant.isActive ?? true);

    if (!nameChanged && !codeChanged && !isActiveChanged) return;

    await this.tenantWriter.update(
      tenantId,
      { name: newTenant.name, code: normalizedCode, isActive: newTenant.isActive },
      options,
      BPP_MANAGED_BY,
    );
  }

  /**
   * Deprovisions every contact account of the partner (leaf-first: user then
   * account, per contact), THEN deletes the tenant — in that order, so the FK
   * from `IamUser`/`IamAccount`/tenant-membership never gets violated.
   *
   * F2 (security): `tenantParentId` is the CALLER-resolved `parentId` of the
   * tenant about to be deleted (typically read via a `relations: { tenant:
   * true }` eager-load on the business partner). Before deleting, this method
   * re-verifies it against the resolved BPP parent tenant id and REFUSES the
   * delete (skips, does not throw) on a mismatch — defends against a
   * repointed/corrupted `tenantId` ever reaching the shared parent tenant (or
   * an unrelated tenant this BC does not own).
   */
  async deprovisionForBusinessPartnerDelete(
    businessPartnerId: string,
    tenantId: string,
    tenantParentId: string | null | undefined,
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

    const expectedParentId = await this.resolveRequiredConfig(BPP_PARENT_TENANT_ID_KEY);
    if (tenantParentId !== expectedParentId) return;

    await this.tenantWriter.deleteById(tenantId, options, BPP_MANAGED_BY);
  }

  /**
   * Splits a business-partner UPDATE payload into its transient `tenant`
   * group (used to sync the child IamTenant) and the persistable
   * `corePayload` — with `tenantId` ALSO stripped (F2, security fix):
   * `tenantId` is bound to the provisioned child tenant and must never be
   * client-editable via this mutation. A client-sent value is silently
   * ignored, not merely unvalidated — it never reaches `Obj.diff` or the
   * update service.
   */
  splitBusinessPartnerUpdatePayload(payload: BusinessPartnerPortalUpdateBusinessPartnerByIdInput): {
    tenant: BusinessPartnerPortalBusinessPartnerTenantGroupInput | undefined;
    corePayload: Omit<BusinessPartnerPortalUpdateBusinessPartnerByIdInput, 'tenant' | 'tenantId'>;
  } {
    const { tenant, tenantId, ...corePayload } = payload;
    return { tenant, corePayload };
  }

  // ── partner-contact: account lifecycle (D5/D6) ──────────────────────────

  /**
   * Provisions `IamAccount` + `IamUser` when `payload.isUser === true`. No-op
   * (beyond the security-owned assignments below) otherwise.
   *
   * F2 (security): `payload.tenantId` is ALWAYS forced from the parent
   * business partner (resolved via `resolvePartnerTenantId`, which reads the
   * repository directly), regardless of `isUser` — a client-supplied
   * `tenantId` is never trusted.
   * F1 (security): `payload.accountId` is ALWAYS owned by this method — set
   * to the newly provisioned account id, or explicitly `null` when
   * `isUser === false` (a client-supplied value is never trusted/persisted).
   */
  async provisionAccountForPartnerContactCreate(
    payload: BusinessPartnerPortalCreatePartnerContactInput,
    password: string | undefined,
    currentAccount: IamAccount,
    options: RepositoryOptions,
  ): Promise<void> {
    const partnerTenantId = await this.resolvePartnerTenantId(payload.businessPartnerId, options);
    this.assertPartnerTenantInCallerScope(partnerTenantId, currentAccount);
    payload.tenantId = partnerTenantId;

    if (!payload.isUser) {
      payload.accountId = null;
      return;
    }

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
   *
   * F2 (security): `payload.tenantId` is ALWAYS forced from the parent
   * business partner (via `previousContact.businessPartnerId` — the
   * ALREADY-PERSISTED, authoritative parent; a client-attempted reparent via
   * `payload.businessPartnerId` is ignored for this derivation).
   * F1 (security): `payload.accountId` is ALWAYS owned by this method in
   * EVERY branch, including the two idempotent ones — a client-tampered
   * value is reverted to the previous persisted `accountId` (or `null`),
   * never left as-is.
   */
  async syncAccountForPartnerContactUpdate(
    payload: BusinessPartnerPortalUpdatePartnerContactByIdInput,
    previousContact: BusinessPartnerPortalPartnerContact,
    password: string | undefined,
    currentAccount: IamAccount,
    options: RepositoryOptions,
  ): Promise<void> {
    const partnerTenantId = await this.resolvePartnerTenantId(
      previousContact.businessPartnerId,
      options,
    );
    this.assertPartnerTenantInCallerScope(partnerTenantId, currentAccount);

    // A payload that RE-PARENTS the contact (changes businessPartnerId) targets a DIFFERENT
    // business partner than the one `partnerTenantId` above resolved. The forcing above
    // deliberately keys off `previousContact.businessPartnerId` (the persisted, authoritative
    // parent), so it never sees a client-attempted reparent — the scope check must reach the NEW
    // target independently, or a caller could move a contact into a partner it does not own while
    // `payload.tenantId` keeps pointing at the tenant it does. Once the target passes its own
    // scope check, BR-BPP-003 requires the account's tenant to follow the PARENT partner, which
    // after the move is the TARGET, not the tenant resolved above.
    let effectiveTenantId = partnerTenantId;
    if (
      payload.businessPartnerId !== undefined &&
      payload.businessPartnerId !== previousContact.businessPartnerId
    ) {
      const targetTenantId = await this.resolvePartnerTenantId(payload.businessPartnerId, options);
      this.assertPartnerTenantInCallerScope(targetTenantId, currentAccount);
      effectiveTenantId = targetTenantId;
    }

    payload.tenantId = effectiveTenantId;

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
        effectiveTenantId,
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

    if (wasUser && willBeUser) {
      // true → true: already provisioned — SYNC the linked IamAccount+IamUser
      // from the incoming payload fields (judgment-day follow-up: this branch
      // was a no-op despite the spec's "SHALL sincronizar"; D6's "no duplicar"
      // only means "don't provision a SECOND account", not "never sync").
      // (F1) still owns payload.accountId — never leave a client-tampered
      // value in place, REGARDLESS of the identity-field guard below.
      payload.accountId = previousContact.accountId ?? null;

      // BR-BPP-003: the account's tenant membership must follow the contact across a move —
      // this IS the branch a real move hits (the contact already had portal access). Detected
      // against `previousContact.tenantId` (the persisted, pre-update value), not `payload.tenantId`
      // (already forced to `effectiveTenantId` above and thus always equal to it).
      const tenantChanged = effectiveTenantId !== previousContact.tenantId;

      // Only call syncAccount when at least one IDENTITY field is actually present OR the tenant
      // changed — an update that touches neither (only isActive/isPrincipal/notes) would
      // otherwise issue an empty IamAccount update and emit a spurious `iam.account.updated`
      // event with no listener consuming it.
      const hasNonEmptyPassword = Boolean(password);
      const hasIdentityField =
        payload.firstName !== undefined ||
        payload.lastName !== undefined ||
        payload.email !== undefined ||
        hasNonEmptyPassword;

      if (payload.accountId && (hasIdentityField || tenantChanged)) {
        // `payload.accountId` was forced to the STORED value two statements above, so this is the
        // one path that reaches syncAccount and it always carries a database-sourced id — which
        // is exactly why it needs verifying: a poisoned `accountId` arrives from the row, not
        // from the request.
        await this.assertAccountProvenance(payload.accountId, previousContact.tenantId);

        await this.accountProvisioner.syncAccount(
          payload.accountId,
          {
            name: payload.firstName ?? undefined,
            surname: payload.lastName ?? undefined,
            email: payload.email ?? undefined,
            // Reset ONLY when a NON-EMPTY password is supplied — an
            // empty/absent password means "leave the current one untouched".
            password: password ? password : undefined,
            tenantId: tenantChanged ? effectiveTenantId : undefined,
          },
          currentAccount,
          options,
          BPP_MANAGED_BY,
        );
      }
      return;
    }

    // false → false: idempotent no-op (D6 — "no duplicar"), but (F1) still
    // overwrite payload.accountId back to the persisted value — never leave
    // a client-tampered value in place.
    payload.accountId = previousContact.accountId ?? null;
  }

  /** Deprovisions the contact's account (if any) — called on partner-contact delete. */
  async deprovisionAccountForPartnerContactDelete(
    partnerContact: Pick<BusinessPartnerPortalPartnerContact, 'accountId'>,
    options: RepositoryOptions,
  ): Promise<void> {
    if (!partnerContact.accountId) return;

    await this.deprovisionContactAccount(partnerContact.accountId, options);
  }

  /**
   * Strips the transient `password` field from a partner-contact create/update
   * payload (F3, security fix, defense-in-depth) — `partner-contact` has no
   * `password` column; this makes the omission EXPLICIT before the payload
   * ever reaches `Obj.diff` or a persistence service call, rather than
   * relying on the write layer to silently ignore an unknown key.
   */
  stripPasswordFromPartnerContactPayload<T extends { password?: unknown }>(
    payload: T,
  ): Omit<T, 'password'> {
    const { password, ...rest } = payload;
    return rest;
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
        roleIds: [roleId],
        tenantIds: [partnerTenantId],
        hasAddChildTenants: false,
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
      BPP_MANAGED_BY,
    );

    return account.id;
  }

  /**
   * Resolves the userId behind an accountId, then deprovisions leaf-first.
   *
   * F1 (security): before deprovisioning, verifies PROVENANCE — the loaded
   * account's `clientId` MUST match the resolved BPP OAuth client id.
   * Refuses (skips, does not throw) when the account no longer exists, or
   * when it does not match — this is the guard that prevents a
   * client-controlled `accountId` (e.g. on a throwaway/repointed contact)
   * from ever deleting an account this BC did not provision.
   */
  private async deprovisionContactAccount(
    accountId: string,
    options: RepositoryOptions,
  ): Promise<void> {
    const account = await this.accountLoader.loadById(accountId);

    if (!account) return; // already gone — nothing to deprovision

    const expectedClientId = await this.resolveRequiredConfig(BPP_OAUTH_CLIENT_ID_KEY);
    if (account.clientId !== expectedClientId) return; // F1 — not BPP-provisioned, refuse

    const userId = account.user?.id;

    if (!userId) {
      throw new ConflictException({
        message: `IamAccount ${accountId} has no associated IamUser; cannot deprovision safely`,
        translation: 'businessPartnerPortal.error.missingUserForAccount',
        placeholders: { accountId },
      });
    }

    await this.accountProvisioner.deprovision(accountId, userId, options, BPP_MANAGED_BY);
  }

  /**
   * Verifies that `accountId` names an account THIS portal provisioned, for THIS contact's
   * tenant, BEFORE anything is written to it — no e-mail, no name, and above all no password.
   *
   * Mirrors the check `deprovisionContactAccount` already performs, with one deliberate
   * difference: that path SKIPS a foreign account, because a foreign account means there is
   * nothing of the portal's to remove. Here the meaning is the opposite — a foreign account means
   * the stored `accountId` is not trustworthy, which is the signature of a contact repointed at
   * someone else's identity. Skipping would return a success the caller could not tell from a
   * real synchronisation, and would leave the poisoned row in place unreported.
   *
   * Both sides of the comparison come from the database — the account through the
   * `IAccountLoader` port, the tenant from the already-persisted contact. Neither is read from
   * the request payload, which is what an attacker controls.
   *
   * The tenant is matched against the account's DIRECT membership (`tenants`, the m2m pivot),
   * which is what `provisionContactAccount` writes via `tenantIds: [partnerTenantId]` — NOT
   * against `dTenants`, whose expansion to descendant tenants would let an account of a PARENT
   * tenant (an administrator's, typically) pass as the contact's own.
   *
   * @rule BR-BPP-003 — the service owns `accountId` and ignores the client's value; this makes
   * that ownership hold for a value that is already stored.
   */
  private async assertAccountProvenance(
    accountId: string,
    contactTenantId: string | null | undefined,
  ): Promise<void> {
    const account = await this.accountLoader.loadById(accountId);
    const expectedClientId = await this.resolveRequiredConfig(BPP_OAUTH_CLIENT_ID_KEY);

    // Fail closed: a missing account, a missing tenant on the contact, or a missing membership
    // all mean "provenance not proven", never "assume it is ours".
    const isPortalAccount = account?.clientId === expectedClientId;
    const belongsToContactTenant = Boolean(
      contactTenantId && account?.tenants?.some((tenant) => tenant.id === contactTenantId),
    );

    if (!isPortalAccount || !belongsToContactTenant) {
      throw new ConflictException({
        message: `IamAccount ${accountId} was not provisioned by this portal for this contact's tenant; it cannot be synchronised`,
        translation: 'businessPartnerPortal.error.foreignAccountNotAllowed',
        placeholders: { accountId },
      });
    }
  }

  /**
   * Resolves the AUTHORITATIVE tenantId for a partner-contact from its parent
   * business partner (F2, security fix) — NEVER trusts a client-supplied
   * `tenantId` on the contact payload; a low-privileged caller could
   * otherwise provision/persist under an arbitrary tenant. Throws
   * NotFoundException if the business partner does not exist.
   */
  private async resolvePartnerTenantId(
    businessPartnerId: string,
    options: RepositoryOptions,
  ): Promise<string> {
    // Repository call (NOT the generated find-by-id SERVICE) — see the import
    // comment above for why: the service's own barrel-sourced constructor
    // param froze `undefined` at real AppModule boot under this cycle.
    const businessPartner = await this.businessPartnerRepository.findById(businessPartnerId, {
      handlerMeta: { repositoryOptions: options },
    });

    if (!businessPartner) {
      throw new NotFoundException({
        message: `BusinessPartnerPortalBusinessPartner with id: ${businessPartnerId}, not found`,
        translation: 'businessPartnerPortal.error.businessPartnerNotFound',
        placeholders: { businessPartnerId },
      });
    }

    return businessPartner.tenantId;
  }

  /**
   * The caller's own `@TenantPolicy` check validates `payload.tenantId` BEFORE this service ever
   * runs — but `resolvePartnerTenantId` above then OVERWRITES that value with the
   * business-partner's ACTUAL tenant, which a low-privileged caller can name via
   * `businessPartnerId` without it ever being checked against their scope. Without this guard, a
   * caller in tenant A could send `{ tenantId: A, businessPartnerId: <a tenant-B partner>,
   * isUser: true, password: '…' }`: the resolver's `@TenantPolicy` sees `tenantId: A` (in scope)
   * and passes, then this service silently re-targets the write at tenant B. Reuses
   * `@TenantPolicy`'s own error (`TenantScopeViolationError`, a 403) so a foreign-tenant business
   * partner fails the SAME way an out-of-scope `tenantId` would have.
   */
  private assertPartnerTenantInCallerScope(
    partnerTenantId: string,
    currentAccount: IamAccount | undefined,
  ): void {
    // Fail closed: a caller with no account, or one whose dTenants is missing/empty, has no
    // tenant scope to grant — never dereference into a TypeError, reject explicitly instead.
    if (!currentAccount?.dTenants?.includes(partnerTenantId)) {
      throw new TenantScopeViolationError({ property: 'businessPartnerId' });
    }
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
