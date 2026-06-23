import { CoreModule } from '@aurora/core.module';
import { AuthenticationModule } from '@aurora/modules/authentication';
import { HandlerRegistryModule } from '@aurora/modules/handler-registry';
import { BridgesModule } from '@bridges/bridges.module';
import { Module } from '@nestjs/common';
import { AppController } from './app.controller';
import { AppService } from './app.service';

@Module({
  imports: [
    CoreModule,
    AuthenticationModule,
    BridgesModule,
    HandlerRegistryModule
  ],
  controllers: [AppController],
  providers: [AppService],
})
export class AppModule {}
