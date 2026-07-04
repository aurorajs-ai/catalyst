import { CoreModule } from '@aurora/core.module';
import { AuthenticationModule } from '@aurora/modules/authentication';
import { HandlerRegistryModule } from '@aurora/modules/handler-registry';
import { HealthModule } from '@aurora/modules/health';
import { BridgesModule } from '@bridges/bridges.module';
import { auroraDrizzleRelations, auroraDrizzleSchema } from '@config/drizzle';
import { Module } from '@nestjs/common';
import { AppController } from './app.controller';
import { AppService } from './app.service';

@Module({
  imports: [
    // group 12.2 (HR-PORTS-001 fix): app.module.ts is the ONE composition
    // root allowed to know about every BC's schema/relations — it assembles
    // them (via `@config/drizzle`, NOT `@aurora/`) and hands the merged
    // `{ schema, relations }` into CoreModule.forRoot(). `@aurora/` stays
    // wholesale-replaceable with zero app-specific knowledge.
    CoreModule.forRoot({
      relations: auroraDrizzleRelations,
      schema: auroraDrizzleSchema,
    }),
    AuthenticationModule,
    BridgesModule,
    HandlerRegistryModule,
    HealthModule
  ],
  controllers: [AppController],
  providers: [AppService],
})
export class AppModule {}
