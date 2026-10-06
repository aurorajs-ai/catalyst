import { Module } from '@nestjs/common';
import { ConfigModule, ConfigService } from '@nestjs/config';
import { ServeStaticModule } from '@nestjs/serve-static';
import type { ServerResponse } from 'node:http';
import { join } from 'path';

@Module({
  imports: [
    ServeStaticModule.forRootAsync({
      imports: [ConfigModule],
      inject: [ConfigService],
      useFactory: (configService: ConfigService) => [
        {
          rootPath: join(process.cwd(), configService.get('STORAGE_ACCOUNT_PUBLIC_PATH')),
          serveRoot: `/${configService.get('STORAGE_ACCOUNT_PUBLIC_PATH')}`,
          serveStaticOptions: {
            // The public storage root holds user uploads served from the backend
            // origin. `script-src 'none'` keeps an uploaded `.svg`/`.html` from
            // running script there (stored XSS), and `nosniff` keeps the browser
            // on the declared Content-Type. Same pair as the private-file route.
            setHeaders: (response: ServerResponse): void => {
              response.setHeader('Content-Security-Policy', "script-src 'none'");
              response.setHeader('X-Content-Type-Options', 'nosniff');
            },
          },
        },
      ],
    }),
  ],
})
export class ServerStaticModule {}
