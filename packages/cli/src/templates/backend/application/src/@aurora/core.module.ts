import {
  CoreEnvironmentInformationController,
  CoreGetFallbackLangController,
  CoreGetFallbackLangHandler,
  CoreGetFallbackLangResolver,
  CoreGetLangsController,
  CoreGetLangsHandler,
  CoreGetLangsResolver,
  CoreGetSearchKeyLangController,
  CoreGetSearchKeyLangHandler,
  CoreGetSearchKeyLangResolver,
  CorePreparationRequestController,
  CoreStatusController,
  DatabaseExceptionFilter,
  DrizzleConfigModule,
  DrizzleConfigModuleOptions,
} from '@aurorajs.dev/core-back';
import { DynamicModule, Module } from '@nestjs/common';
import { APP_FILTER } from '@nestjs/core';
import {
  CriteriaConfigModule,
  GraphQLConfigModule,
  MailerCLientModule,
  RequestContextModule,
} from './modules/index.js';
import { SharedModule } from './shared.module.js';

/**
 * `forRoot`-parameterized (group 12.2, HR-PORTS-001 fix — decisión del
 * usuario 2026-07-04): `@aurora` must be wholesale-replaceable (delete &
 * paste) with ZERO app-specific knowledge. The merged Drizzle
 * schema/relations used to be assembled INSIDE this file
 * (`./persistence/aurora-drizzle-schema`), importing all 9 BCs from
 * `@app/**` — an upward `@aurora → @app` inversion HR-PORTS-001 forbids.
 *
 * The assembly now lives in app territory (`@config/drizzle/`, see its
 * header for the full rationale) and `app.module.ts` — the ONE composition
 * root that is ALLOWED to know about every BC — passes it in here as plain
 * data. `CoreModule` only ever sees the opaque `DrizzleConfigModuleOptions`
 * shape re-exported by `@aurorajs.dev/core-back` (the framework package,
 * not app-specific), so it forwards `{ schema, relations }` straight through
 * to `DrizzleConfigModule.forRoot()` without knowing what a "BC" is.
 */
@Module({})
export class CoreModule {
  static forRoot(options: DrizzleConfigModuleOptions): DynamicModule {
    return {
      module: CoreModule,
      imports: [
        CriteriaConfigModule,
        DrizzleConfigModule.forRoot(options),
        GraphQLConfigModule,
        MailerCLientModule.forRootAsync(),
        RequestContextModule,
        SharedModule,
      ],
      controllers: [
        CoreEnvironmentInformationController,
        CoreGetFallbackLangController,
        CoreGetLangsController,
        CoreGetSearchKeyLangController,
        CorePreparationRequestController,
        CoreStatusController,
      ],
      providers: [
        // Registered once for the whole app: database errors never reach a client with SQL.
        { provide: APP_FILTER, useClass: DatabaseExceptionFilter },
        CoreGetFallbackLangHandler,
        CoreGetFallbackLangResolver,
        CoreGetLangsHandler,
        CoreGetLangsResolver,
        CoreGetSearchKeyLangHandler,
        CoreGetSearchKeyLangResolver,
      ],
    };
  }
}
