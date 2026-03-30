import { IamModule } from '@api/iam/iam.module';
import { CoreModule } from '@aurora/core.module';
import { Module } from '@nestjs/common';
import { AppController } from './app.controller';
import { AppService } from './app.service';

@Module({
  imports: [CoreModule, IamModule],
  controllers: [AppController],
  providers: [AppService],
})
export class AppModule {}
