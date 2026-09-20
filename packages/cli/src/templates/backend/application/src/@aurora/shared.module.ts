import {
  AuditingRunner,
  AuditingRunnerDisabledImplementationService,
  CoreAddI18nConstraintService,
  CoreGetContentLanguageObjectService,
  CoreGetFallbackLangService,
  CoreGetLangsService,
  CoreGetSearchKeyLangService,
  CoreI18nEmbeddedService,
} from '@aurorajs.dev/core-back';
import { langProviderBindings } from '@config/lang/index.js';
import { CacheModule } from '@nestjs/cache-manager';
import { Module } from '@nestjs/common';
import { ConfigModule } from '@nestjs/config';
import { EventEmitterModule } from '@nestjs/event-emitter';
import { CoreGetFallbackLangFromJsonService, CoreGetLangsFromJsonService } from './modules';

@Module({
  imports: [
    CacheModule.register({ isGlobal: true, ttl: 0 }),
    ConfigModule.forRoot({
      isGlobal: true,
      envFilePath: ['.env'],
    }),
    EventEmitterModule.forRoot()
  ],
  providers: [
    CoreAddI18nConstraintService,
    CoreGetContentLanguageObjectService,
    CoreGetSearchKeyLangService,
    CoreI18nEmbeddedService,
    {
      provide: AuditingRunner,
      useClass: AuditingRunnerDisabledImplementationService,
    },
    // Provider selector (D1): the composition point at `@config/lang` hand-wires
    // each abstract contract (CoreGetLangsService, CoreGetFallbackLangService)
    // to a concrete adapter — this repo's JSON implementation. Provider choice
    // is a per-project code decision made in that file, not an env var. This
    // module owns NO concrete-adapter knowledge — only the binding array.
    ...langProviderBindings,
  ],
  exports: [
    AuditingRunner,
    CoreAddI18nConstraintService,
    CoreGetContentLanguageObjectService,
    CoreGetFallbackLangService,
    CoreGetLangsService,
    CoreGetSearchKeyLangService,
    CoreI18nEmbeddedService
  ],
})
export class SharedModule {}
