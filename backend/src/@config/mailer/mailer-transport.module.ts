// Deep import (NOT the '@aurora/modules/mailer' barrel) is required to break a circular
// dependency: the barrel re-exports MailerCLientModule, which imports this very module
// (@config/mailer) — going through the barrel would read MailerSMTPTransportService off a
// half-initialized module and bake `useClass: undefined` into the provider, crashing bootstrap.
import { MailerSMTPTransportService } from '@aurora/modules/mailer/mailer-smtp-transport.service.js';
import { MailerTransportService } from '@aurorajs.dev/core-back';
import { HttpModule } from '@nestjs/axios';
import { Module } from '@nestjs/common';

@Module({
  imports: [HttpModule],
  providers: [
    {
      provide: MailerTransportService,
      useClass: MailerSMTPTransportService,
    },
  ],
  exports: [MailerTransportService],
})
export class MailerTransportModule {}
