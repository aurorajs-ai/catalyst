import { IamCreateBoundedContextsHandler } from '@app/iam/bounded-context/application/create/iam-create-bounded-contexts.handler.js';
import { IamCreatePermissionsHandler } from '@app/iam/permission/application/create/iam-create-permissions.handler.js';
import {
  BoundedContextDeclaration,
  SeederBoundedContext,
  SeederPermission,
  WithSystemContext,
} from '@aurorajs.dev/core-back';
import { Injectable, OnApplicationBootstrap } from '@nestjs/common';
import { DiscoveryService } from '@nestjs/core';

/**
 * Registers in IAM every bounded context and permission that the application's bounded contexts
 * declare through a `BoundedContextDeclaration` provider.
 *
 * Runs in `onApplicationBootstrap`, never `onModuleInit`: migrations run in `onModuleInit` in
 * module-distance order, so an earlier write could reach the database before them on a cold boot.
 *
 * One merged upsert per table instead of one per declaration: permission names carry their bounded
 * context prefix, and a name declared twice makes Postgres reject the statement
 * (`ON CONFLICT DO UPDATE command cannot affect row a second time`). A per-declaration upsert would
 * quietly re-parent the first permission to the second bounded context. The failure is the point,
 * so a rejected write is not caught: it fails the boot.
 *
 * The handlers are imported by file, not through their module barrels: the permission handlers
 * import `@app/iam/shared`, so a barrel import here closes a cycle and, when `@app/iam/permission`
 * is the first entry point, throws a TDZ error on the constructor metadata.
 *
 * Guarantee: every bounded context is written before any permission, and both writes finish inside
 * this hook, so the `onApplicationBootstrap` of any module that runs later sees the rows. No
 * guarantee against `IamBootstrapSeeder`: neither depends on the other, so Nest may run them in the
 * same `hierarchyLevel` under `Promise.all`. Its admin-role attachment self-heals on the next boot.
 */
@Injectable()
export class IamBoundedContextDeclarationCollector implements OnApplicationBootstrap {
  constructor(
    private readonly discovery: DiscoveryService,
    private readonly createBoundedContextsHandler: IamCreateBoundedContextsHandler,
    private readonly createPermissionsHandler: IamCreatePermissionsHandler,
  ) {}

  @WithSystemContext('iam.bounded-context-collector')
  async onApplicationBootstrap(): Promise<void> {
    const declarations = this.findDeclarations();
    if (declarations.length === 0) return;

    const boundedContexts: SeederBoundedContext[] = declarations.flatMap(
      (declaration) => declaration.boundedContexts,
    );
    const permissions: SeederPermission[] = declarations.flatMap(
      (declaration) => declaration.permissions,
    );

    await this.createBoundedContextsHandler.main(boundedContexts, {
      timezone: process.env.TZ,
      repositoryOptions: {
        conflictTarget: ['root'],
        conflictUpdateFields: ['name', 'sort', 'isActive'],
      },
    });

    await this.createPermissionsHandler.main(permissions, {
      timezone: process.env.TZ,
      repositoryOptions: {
        conflictTarget: ['name'],
        conflictUpdateFields: ['boundedContextId'],
      },
    });
  }

  private findDeclarations(): BoundedContextDeclaration[] {
    const declarations: BoundedContextDeclaration[] = [];

    for (const wrapper of this.discovery.getProviders()) {
      const instance: unknown = wrapper.instance;
      if (instance instanceof BoundedContextDeclaration) declarations.push(instance);
    }

    return declarations;
  }
}
