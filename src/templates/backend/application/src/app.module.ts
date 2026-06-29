import { CoreModule } from '@aurora/core.module';
import { AuthenticationModule } from '@aurora/modules/authentication';
import { HandlerRegistryModule } from '@aurora/modules/handler-registry';
import { HealthModule } from '@aurora/modules/health';
import { BridgesModule } from '@bridges/bridges.module';
import { Module } from '@nestjs/common';
import { AppController } from './app.controller';
import { AppService } from './app.service';

@Module({
  imports: [
    CoreModule,
    AuthenticationModule,
    BridgesModule,
    HandlerRegistryModule,
    HealthModule,
  ],
  controllers: [AppController],
  providers: [AppService],
})
export class AppModule {}
