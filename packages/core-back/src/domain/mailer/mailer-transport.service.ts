import { MailerOptions } from '@nestjs-modules/mailer';

export abstract class MailerTransportService {
  abstract getTransport(): NonNullable<MailerOptions['transport']>;
}
