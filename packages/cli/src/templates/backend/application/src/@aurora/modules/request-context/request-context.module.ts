import { MiddlewareConsumer, Module, NestModule } from '@nestjs/common';
import { requestContextMiddleware } from './request-context.middleware.js';

/**
 * Registers `requestContextMiddleware` on every route. It is a module, not an `app.use` in
 * `main.ts`, so the end-to-end tests (which never run `main.ts`) get the same context as production.
 * Composed app-wide by `CoreModule.forRoot`, like `GraphQLConfigModule`, not by `AuthenticationModule`
 * (HR-MODGRAPH-001: that module is a leaf). `AuthenticationJwtGuard` only needs the static
 * core-back facade; a composition without this middleware makes its `setIdentity` throw visibly.
 * A test module that composes its own modules and uses the guard imports it itself.
 */
@Module({})
export class RequestContextModule implements NestModule {
  configure(consumer: MiddlewareConsumer): void {
    consumer.apply(requestContextMiddleware).forRoutes('*');
  }
}
