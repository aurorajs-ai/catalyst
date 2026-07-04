/**
 * @aurora-catalyst-generated
 * @source cliter/hub/app.aurora.yaml
 */
import { HubApp, HubAppCredentials, HubCreateAppInput } from '@api/graphql';
// From @app/iam/shared (leaf constants), NOT @api/iam/iam-bootstrap.seeder: that
// reverse-layer import (@app → @api) closed a module-load cycle under Jest's
// ordering — NestJS surfaced it as "A circular dependency has been detected
// inside HubModule" (an undefined entry in HubModule's providers array).
import { BOOTSTRAP_ADMIN_ROLE_ID } from '@app/iam/shared';
// Deep service imports (NOT the '@app/hub/app' barrel): this handler is
// deep-imported FIRST by the hub e2e specs; a self-barrel import makes the
// barrel evaluate mid-handler-initialization and freeze `undefined` into
// HubAppHandlers — NestJS then throws the misleading "circular dependency
// detected inside HubModule" at TestingModule.compile().
import { HubCreateAppService } from '@app/hub/app/application/create/hub-create-app.service';
import { HubFindAppByIdService } from '@app/hub/app/application/find/hub-find-app-by-id.service';
import { HubAppFieldSchema, hubAppAccessPermissionName } from '@app/hub/app/domain';
import { hubValidateRedirectUri } from '@app/hub/app/shared';
import {
  ApplySchema,
  DRIZZLE_CONNECTION,
  EmitEvent,
  HandlerMeta,
  QueryStatement,
} from '@aurorajs.dev/core-back';
import type { IIamBoundedContextWriter } from '@bridges/iam/bounded-context';
import { IAM_BOUNDED_CONTEXT_WRITER } from '@bridges/iam/bounded-context';
import type { IIamPermissionWriter } from '@bridges/iam/permission';
import { IAM_PERMISSION_WRITER } from '@bridges/iam/permission';
import type { IOAuthApplicationProvisioner } from '@bridges/o-auth/application';
import { OAUTH_APPLICATION_PROVISIONER } from '@bridges/o-auth/application';
import {
  BadRequestException,
  ConflictException,
  Inject,
  Injectable,
  InternalServerErrorException,
} from '@nestjs/common';
import { EventEmitter2 } from '@nestjs/event-emitter';
import { randomUUID } from 'node:crypto';

/**
 * Minimal transaction-opening surface of the Drizzle connection this handler
 * needs (kept structural so unit tests mock it without a live Postgres). The
 * callback-scoped `tx` handle is what travels through
 * `repositoryOptions.transaction` (design D3/D6).
 */
interface HubTransactionalConnection {
  transaction<T>(callback: (tx: unknown) => Promise<T>): Promise<T>;
}

@Injectable()
export class HubCreateAppHandler {
  constructor(
    private readonly eventEmitter: EventEmitter2,
    private readonly createService: HubCreateAppService,
    private readonly findByIdService: HubFindAppByIdService,
    /* #region customizations */
    @Inject(OAUTH_APPLICATION_PROVISIONER)
    private readonly provisioner: IOAuthApplicationProvisioner,
    @Inject(DRIZZLE_CONNECTION)
    private readonly db: HubTransactionalConnection,
    @Inject(IAM_PERMISSION_WRITER)
    private readonly permissionWriter: IIamPermissionWriter,
    @Inject(IAM_BOUNDED_CONTEXT_WRITER)
    private readonly boundedContextWriter: IIamBoundedContextWriter,
    /* #endregion customizations */
  ) {}

  @EmitEvent('hub.app.created')
  @ApplySchema(HubAppFieldSchema)
  async main(payload: HubCreateAppInput, handlerMeta?: HandlerMeta): Promise<HubApp> {
    /* #region customizations */
    // Field-schema `rules` do not support pattern/regex today (handler-only).
    if (!/^[a-z0-9-]+$/.test(payload.code)) {
      throw new BadRequestException(
        `App code "${payload.code}" is invalid. Codes must contain only lowercase letters, digits, and hyphens (^[a-z0-9-]+$).`,
      );
    }

    hubValidateRedirectUri(payload.redirectUri);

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
    // MANUALLY MAINTAINED: Drizzle transaction (callback-scoped) — all writes join
    // this transaction. Any throw inside the callback rolls the whole operation back.
    // D3/D6: the tx handle originates here and travels through the ports as
    // repositoryOptions.transaction (F1's getConnection() consumes it).
    // @rule BR-HUB-APP-014
    // ————————————————————————————————————————————————————————————————————————
    let credentialBundle:
      | { applicationId: string; code: string; secret: string; redirectUri: string }
      | undefined;

    await this.db.transaction(async (t) => {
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
      // Guard (two reads, INSIDE the transaction):
      //   Both guard reads receive txRepoOptions, and the Drizzle engine threads
      //   repositoryOptions.transaction through READS exactly like writes
      //   (DrizzleRepositoryBase.getConnection() resolves the tx handle for
      //   executeFindFirst/executeFindMany). The Sequelize-era "reads run on the
      //   pool connection" limitation is gone: these guards run on the TX
      //   connection and see committed rows PLUS this TX's own prior writes.
      //   They still cannot see OTHER transactions' uncommitted rows, so
      //   concurrent same-code registrations are serialized by the UNIQUE index on
      //   o_auth_application.code: a race winner's INSERT succeeds; the loser's INSERT
      //   violates the unique index, aborting its entire TX and rolling back all 7 writes.
      //   A DB-level unique constraint on iam_bounded_context.name / iam_permission.name
      //   would provide an additional hard guarantee but remains a noted non-goal (Q4).
      //
      //   If code or hub.app.<code>.access already exists as a BC/permission name → throw
      //   ConflictException. The throw rolls back the entire TX: no HubApp, no OAuthApp,
      //   no BC, no permission.
      //
      // Writes 5–7 (inside the same TX):
      //   5. Create the per-app IamBoundedContext (name = code)
      //   6. Create the dynamic permission hub.app.<code>.access tied to the new BC
      //   7. Attach it to the bootstrap Administrator role (best-effort, no-op if absent)
      // ──────────────────────────────────────────────────────────────────────
      const code = payload.code as string;
      const permissionName = hubAppAccessPermissionName(code);
      const txRepoOptions = txOptions.repositoryOptions ?? {};

      // Guard — BC name collision
      const existingBcId = await this.boundedContextWriter.findIdByName(code, txRepoOptions);
      if (existingBcId) {
        throw new ConflictException(
          `Bounded context name "${code}" is already taken; choose a different app code`,
        );
      }

      // Guard — permission name collision
      const existingPermId = await this.permissionWriter.findIdByName(
        permissionName,
        txRepoOptions,
      );
      if (existingPermId) {
        throw new ConflictException(
          `Permission "${permissionName}" already exists; choose a different app code`,
        );
      }

      // Write 5 — per-app IamBoundedContext
      const bcId = randomUUID();
      await this.boundedContextWriter.createForApp(
        { id: bcId, name: code, root: code, sort: 0, isActive: true },
        txRepoOptions,
      );

      // Write 6 — dynamic permission hub.app.<code>.access tied to the new BC
      const permissionId = randomUUID();
      await this.permissionWriter.createForBoundedContext(
        { id: permissionId, name: permissionName, boundedContextId: bcId },
        txRepoOptions,
      );

      // Write 7 — attach to bootstrap Administrator role (best-effort, no-op if absent)
      // Visibility note (@rule BR-IAM-ACCOUNT-001): an already-logged-in admin does NOT see
      // this new permission in their dPermissions snapshot immediately. dPermissions is a
      // snapshot embedded in the JWT at token issuance time; the admin will see the new app
      // in their launchpad only after their next token issuance (login or token refresh).
      await this.permissionWriter.attachToRole(
        permissionId,
        BOOTSTRAP_ADMIN_ROLE_ID,
        txRepoOptions,
      );
    });

    // 3. Fetch the committed HubApp post-transaction with the application relation
    //    loaded so the create response is complete. The read runs post-commit BY
    //    DESIGN, not because of any threading limitation (the engine does thread
    //    repositoryOptions.transaction through reads — see guard note above): it
    //    sits outside the tx callback, where the tx handle is already out of scope,
    //    and deliberately reads the COMMITTED state for the response. Post-commit,
    //    both hub_app and o_auth_application are visible to any connection so the
    //    relation load succeeds.
    const app = await this.findByIdService.main(
      payload.id,
      { relations: { application: true } } satisfies QueryStatement,
      handlerMeta,
    );

    // ————————————————————————————————————————————————————————————————————————
    // MANUALLY MAINTAINED: attach one-time credential bundle (D4).
    // credentials is populated ONLY on the create response; all reads return null.
    // The secret is never stored; copy before closing the dialog.
    //
    // We return a plain object with credentials spread on top so the bundle
    // survives @Format's JSON serialization pass. Drizzle rows are already plain
    // objects (no dataValues indirection), so JSON.parse(JSON.stringify(app)) is
    // a cheap defensive normalization kept for parity with the incumbent.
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
