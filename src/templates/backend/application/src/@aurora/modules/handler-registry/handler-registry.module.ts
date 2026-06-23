import { Global, Module } from '@nestjs/common';
import { DiscoveryModule } from '@nestjs/core';
import { KeyedHandlerRegistry } from './keyed-handler-registry';

/**
 * Framework-level module that makes `KeyedHandlerRegistry` available globally.
 *
 * Marked @Global() so any module (e.g. SapSyncWorker in the SAP integration BC)
 * can inject `KeyedHandlerRegistry` without having to import this module explicitly.
 *
 * Imports `DiscoveryModule` from `@nestjs/core` — required for `DiscoveryService`
 * which the registry uses in `onModuleInit` to scan all registered providers.
 *
 * No BC or @app imports — HR-PORTS-001 COMPLY.
 */
@Global()
@Module({
  imports: [DiscoveryModule],
  providers: [KeyedHandlerRegistry],
  exports: [KeyedHandlerRegistry],
})
export class HandlerRegistryModule {}
