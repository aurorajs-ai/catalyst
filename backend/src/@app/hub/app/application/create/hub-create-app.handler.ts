/**
 * @aurora-catalyst-generated
 * @source cliter/hub/app.aurora.yaml
 *
 * MANUALLY MAINTAINED BLOCK (design D3 — first multi-write transaction):
 *   The transaction ORIGINATES here and TRAVELS THROUGH THE PORT.
 *   Pattern for reuse: open the transaction in the handler that owns the use case;
 *   thread it as `repositoryOptions.transaction` through every service and cross-BC port;
 *   the port contract takes `RepositoryOptions` so the transaction crosses the BC boundary
 *   without leaking Sequelize types into the consumer.
 *
 *   Any throw inside the callback rolls back the entire sequence — HubApp + OAuthApplication
 *   + OAuthClient + pivot — leaving no orphan rows (atomicity, correctness-over-throughput).
 *
 * @see openspec/changes/add-hub-oauth-provisioning/design.md — decision D3
 */
import { HubApp, HubAppCredentials, HubCreateAppInput } from '@api/graphql';
import { HubCreateAppService, HubFindAppByIdService } from '@app/hub/app';
import { HubAppFieldSchema } from '@app/hub/app/domain';
import type { IIamBoundedContextWriter } from '@bridges/iam/bounded-context/ports';
import { IAM_BOUNDED_CONTEXT_WRITER } from '@bridges/iam/bounded-context/ports/iam-bounded-context-writer.token';
import type { IIamPermissionWriter } from '@bridges/iam/permission/ports';
import { IAM_PERMISSION_WRITER } from '@bridges/iam/permission/ports/iam-permission-writer.token';
import type { IOAuthApplicationProvisioner } from '@bridges/o-auth/application/ports';
import { OAUTH_APPLICATION_PROVISIONER } from '@bridges/o-auth/application/ports/o-auth-application-provisioner.token';
import { validateRedirectUri } from '@bridges/o-auth/application/adapters/validate-redirect-uri';
import { BOOTSTRAP_ADMIN_ROLE_ID } from '@api/iam/iam-bootstrap.seeder';
import { ApplySchema, EmitEvent, HandlerMeta } from '@aurorajs.dev/core-back';
import { BadRequestException, ConflictException, Inject, Injectable, InternalServerErrorException } from '@nestjs/common';
import { EventEmitter2 } from '@nestjs/event-emitter';
import { randomUUID } from 'node:crypto';
import { Sequelize } from 'sequelize-typescript';

@Injectable()
export class HubCreateAppHandler {
  constructor(
    private readonly eventEmitter: EventEmitter2,
    private readonly createService: HubCreateAppService,
    private readonly findByIdService: HubFindAppByIdService,
    // ───────────────────────────────────────────────────────────────────────
    // MANUALLY MAINTAINED: cross-BC provisioner (zero-leak port, design D2/D3)
    // ───────────────────────────────────────────────────────────────────────
    @Inject(OAUTH_APPLICATION_PROVISIONER)
    private readonly provisioner: IOAuthApplicationProvisioner,
    private readonly sequelize: Sequelize,
    // ───────────────────────────────────────────────────────────────────────
    // MANUALLY MAINTAINED: cross-BC IAM writer ports (H2.5, design D2a/D2b)
    // ───────────────────────────────────────────────────────────────────────
    @Inject(IAM_PERMISSION_WRITER)
    private readonly permissionWriter: IIamPermissionWriter,
    @Inject(IAM_BOUNDED_CONTEXT_WRITER)
    private readonly boundedContextWriter: IIamBoundedContextWriter,
  ) {}

  @EmitEvent('hub.app.created')
  @ApplySchema(HubAppFieldSchema)
  async main(payload: HubCreateAppInput, handlerMeta?: HandlerMeta): Promise<HubApp> {
    // ————————————————————————————————————————————————————————————————————————
    // MANUALLY MAINTAINED: validate `code` charset — must match ^[a-z0-9-]+$
    // (no dots, no uppercase, no spaces, no unicode, no underscores).
    // Enforced at the handler level; the YAML description notes this constraint.
    // Field-schema `rules` do not support pattern/regex today (handler-only).
    // ————————————————————————————————————————————————————————————————————————
    const codeValue = payload.code as string;
    if (!/^[a-z0-9-]+$/.test(codeValue)) {
      throw new BadRequestException(
        `App code "${codeValue}" is invalid. Codes must contain only lowercase letters, digits, and hyphens (^[a-z0-9-]+$).`,
      );
    }

    // ————————————————————————————————————————————————————————————————————————
    // MANUALLY MAINTAINED: validate redirectUri before opening the transaction
    // ————————————————————————————————————————————————————————————————————————
    validateRedirectUri(payload.redirectUri);

    // ————————————————————————————————————————————————————————————————————————
    // MANUALLY MAINTAINED: fail fast if APP_URL is not configured.
    // APP_URL = this central backend's public base URL.
    // Satellites consume it as OAUTH_HUB_SERVER_URL in their .env.
    // hubServerUrl is shown once in the credential bundle — an empty value
    // produces a broken .env for the operator. Throw before opening the
    // transaction so no rows are written under a misconfigured environment.
    // ————————————————————————————————————————————————————————————————————————
    const hubServerUrl = process.env.APP_URL;
    if (!hubServerUrl) {
      throw new InternalServerErrorException(
        'APP_URL environment variable is not set. Cannot build the credential bundle hubServerUrl (satellite env: OAUTH_HUB_SERVER_URL).',
      );
    }

    // A stable clientId for the OAuthClient; derived here so both writes share
    // the same pair (applicationId ↔ clientId) atomically.
    const clientId = randomUUID();

    // ————————————————————————————————————————————————————————————————————————
    // MANUALLY MAINTAINED: Sequelize transaction — all writes join this transaction.
    // Any throw inside the callback rolls the whole operation back (atomicity).
    // D3: transaction originates here, travels through the port as repositoryOptions.transaction.
    // ————————————————————————————————————————————————————————————————————————
    let credentialBundle: { applicationId: string; code: string; secret: string; redirectUri: string } | undefined;

    await this.sequelize.transaction(async (t) => {
      const txOptions: HandlerMeta = {
        ...handlerMeta,
        timezone: handlerMeta?.timezone ?? process.env.TZ,
        repositoryOptions: {
          ...handlerMeta?.repositoryOptions,
          transaction: t,
        },
      };

      // 1. Persist HubApp (joins the transaction)
      await this.createService.main(payload, txOptions);

      // 2. Provision OAuthApplication + OAuthClient + pivot atomically
      credentialBundle = await this.provisioner.provision(
        {
          applicationId: payload.applicationId,
          clientId,
          code: payload.code as string,
          name: payload.name as string,
          redirectUri: payload.redirectUri as string,
        },
        txOptions.repositoryOptions ?? {},
      );

      // ──────────────────────────────────────────────────────────────────────
      // MANUALLY MAINTAINED: namespace-collision guard + IAM writes (H2.5, D-collision + D3)
      //
      // Guard (two reads, both COMMITTED-snapshot reads):
      //   SequelizeCatalystRepository passes repositoryOptions as the second positional
      //   argument to Model.findOne/findAll, which Sequelize silently ignores — the
      //   transaction object inside txRepoOptions is NOT threaded to the read path.
      //   These guards therefore see COMMITTED rows only, not uncommitted same-TX rows.
      //   Concurrent same-code registrations are serialized by the UNIQUE index on
      //   o_auth_application.code: a race winner's INSERT succeeds; the loser's INSERT
      //   violates the unique index, aborting its entire TX and rolling back all 7 writes.
      //   A DB-level unique constraint on iam_bounded_context.name / iam_permission.name
      //   would provide an additional hard guarantee but remains a noted non-goal (Q4).
      //
      //   If code or code.access already exists as a committed BC/permission name → throw
      //   ConflictException. The throw rolls back the entire TX: no HubApp, no OAuthApp,
      //   no BC, no permission.
      //
      // Writes 5–7 (inside the same TX):
      //   5. Create the per-app IamBoundedContext (name = code)
      //   6. Create the dynamic permission <code>.access tied to the new BC
      //   7. Attach it to the bootstrap Administrator role (best-effort, no-op if absent)
      // ──────────────────────────────────────────────────────────────────────
      const code = payload.code as string;
      const txRepoOptions = txOptions.repositoryOptions ?? {};

      // Guard — BC name collision
      const existingBcId = await this.boundedContextWriter.findIdByName(code, txRepoOptions);
      if (existingBcId) {
        throw new ConflictException(
          `Bounded context name "${code}" is already taken; choose a different app code`,
        );
      }

      // Guard — permission name collision
      const existingPermId = await this.permissionWriter.findIdByName(`${code}.access`, txRepoOptions);
      if (existingPermId) {
        throw new ConflictException(
          `Permission "${code}.access" already exists; choose a different app code`,
        );
      }

      // Write 5 — per-app IamBoundedContext
      const bcId = randomUUID();
      await this.boundedContextWriter.createForApp(
        { id: bcId, name: code, root: code, sort: 0, isActive: true },
        txRepoOptions,
      );

      // Write 6 — dynamic permission <code>.access tied to the new BC
      const permissionId = randomUUID();
      await this.permissionWriter.createForBoundedContext(
        { id: permissionId, name: `${code}.access`, boundedContextId: bcId },
        txRepoOptions,
      );

      // Write 7 — attach to bootstrap Administrator role (best-effort, no-op if absent)
      // Visibility note (@rule BR-IAM-ACCOUNT-001): an already-logged-in admin does NOT see
      // this new permission in their dPermissions snapshot immediately. dPermissions is a
      // snapshot embedded in the JWT at token issuance time; the admin will see the new app
      // in their dashboard only after their next token issuance (login or token refresh).
      await this.permissionWriter.attachToRole(permissionId, BOOTSTRAP_ADMIN_ROLE_ID, txRepoOptions);
    });

    // 3. Fetch the committed HubApp post-transaction with the application association
    //    included so the create response is complete. The read runs post-commit because
    //    SequelizeCatalystRepository.findById passes repositoryOptions as a second arg
    //    to Model.findOne (which Sequelize silently ignores), meaning the transaction
    //    cannot be threaded through to the read path. Post-commit, both hub_app and
    //    o_auth_application are visible to any connection so the join succeeds.
    const app = await this.findByIdService.main(
      payload.id,
      { include: [{ association: 'application' }] },
      handlerMeta,
    );

    // ————————————————————————————————————————————————————————————————————————
    // MANUALLY MAINTAINED: attach one-time credential bundle (D4).
    // credentials is populated ONLY on the create response; all reads return null.
    // The secret is never stored; copy before closing the dialog.
    //
    // FIX: We return a plain object instead of mutating the Sequelize model
    // instance. @Format serializes via JSON.parse(JSON.stringify(record)) which
    // triggers Sequelize .toJSON() → .get({ plain: true }) → only dataValues
    // survive. A runtime-assigned property on the model instance is NOT in
    // dataValues and is therefore stripped before the GraphQL response is built.
    //
    // JSON.parse(JSON.stringify(app)) extracts the same plain-object snapshot
    // that @Format would produce; spreading credentials on top puts the bundle
    // in the plain object so it survives the decorator's serialization pass.
    // ————————————————————————————————————————————————————————————————————————
    const plainApp = JSON.parse(JSON.stringify(app)) as HubApp;

    const credentials: HubAppCredentials | null = credentialBundle
      ? {
          hubServerUrl,
          code: credentialBundle.code,
          secret: credentialBundle.secret,
          redirectUri: credentialBundle.redirectUri,
        }
      : null;

    return { ...plainApp, credentials };
  }
}
