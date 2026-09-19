import { MailerTransportService } from '@aurorajs.dev/core-back';
import { MailerTransportModule } from '@config/mailer/index.js';
import { MailerModule, MailerOptions } from '@nestjs-modules/mailer';
import { MjmlAdapter } from '@nestjs-modules/mailer/adapters/mjml.adapter';
import { DynamicModule, Module } from '@nestjs/common';
import { ConfigModule, ConfigService } from '@nestjs/config';
import { AcceptLanguageResolver, I18nModule, I18nService, QueryResolver } from 'nestjs-i18n';
import { join } from 'node:path';

const customI18nHelper = (i18nService: I18nService) => {
  return (key: string, context: any) => {
    const lang = context?.data?.root?.lang || 'en';
    const args = context?.hash || {};
    return i18nService.t(key, { lang, args });
  };
};

@Module({})
export class MailerCLientModule {
  public static forRootAsync(): DynamicModule {
    if (process.env.MAILER_ENABLED !== 'true') {
      return {
        module: MailerCLientModule,
      };
    }

    const srcPath = join(import.meta.dirname, '..', '..', '..');

    return {
      module: MailerCLientModule,
      imports: [
        I18nModule.forRoot({
          fallbackLanguage: 'en',
          loaderOptions: {
            path: join(srcPath, 'i18n'),
            watch: true,
          },
          resolvers: [
            {
              use: QueryResolver,
              options: ['lang'],
            },
            AcceptLanguageResolver,
          ],
        }),
        MailerModule.forRootAsync({
          imports: [ConfigModule, MailerTransportModule],
          inject: [ConfigService, I18nService, MailerTransportService],
          useFactory: (
            configService: ConfigService,
            i18nService: I18nService,
            mailerTransportService: MailerTransportService<NonNullable<MailerOptions['transport']>>,
          ) => ({
            transport: mailerTransportService.getTransport(),
            defaults: {
              from: configService.get<string>('MAILER_FROM'),
            },
            template: {
              dir: join(srcPath, 'assets', 'email', 'templates'),
              adapter: new MjmlAdapter(
                'handlebars',
                { inlineCssEnabled: false },
                { handlebar: { helper: { t: customI18nHelper(i18nService) } } },
              ),
              options: {
                strict: true,
              },
            },
          }),
        }),
      ],
    };
  }
}
