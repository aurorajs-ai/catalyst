import { MiddlewareConsumer, Module, NestModule } from '@nestjs/common';
import { requestContextMiddleware } from './request-context.middleware.js';

/**
 * Registers `requestContextMiddleware` on every route. It is a module, not an `app.use` in
 * `main.ts`, so the end-to-end tests (which never run `main.ts`) get the same context as production.
 * Imported by `AuthenticationModule`, whose guard cannot work without an open context.
 */
@Module({})
export class RequestContextModule implements NestModule {
  configure(consumer: MiddlewareConsumer): void {
    consumer.apply(requestContextMiddleware).forRoutes('*');
  }
}
