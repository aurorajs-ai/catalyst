import { Controller, Get } from '@nestjs/common';
import { ConfigService } from '@nestjs/config';
import { createHash, createPublicKey } from 'node:crypto';
import { readFileSync } from 'node:fs';

const DEFAULT_PUBLIC_KEY_PATH = './.keys/oauth-public.key';

interface JwksDocument {
  keys: Array<{
    kty: string;
    alg: string;
    use: string;
    kid: string;
    n?: string;
    e?: string;
  }>;
}

/**
 * RFC 7517 — JSON Web Key Set endpoint. Serves this instance's RSA public key so that
 * other catalyst deployments running in `OAUTH_STRATEGY=aurora-hub` mode can validate
 * the access tokens this instance issues. The endpoint is mounted at the root path
 * (NOT under the `/api` global prefix); `main.ts` excludes `.well-known/jwks.json`.
 */
@Controller()
export class JwksController {
  private readonly jwks: JwksDocument;

  constructor(configService: ConfigService) {
    const publicKeyPath = configService.get<string>(
      'OAUTH_PUBLIC_KEY_PATH',
      DEFAULT_PUBLIC_KEY_PATH,
    );
    const publicKeyPem = readFileSync(publicKeyPath, 'utf-8');

    const keyObject = createPublicKey({ key: publicKeyPem, format: 'pem' });
    const jwk = keyObject.export({ format: 'jwk' }) as { n?: string; e?: string };

    // Deterministic kid from the PEM content. Allows clients to cache by key id and
    // detect rotation when the kid changes.
    const kid = createHash('sha256').update(publicKeyPem).digest('hex').substring(0, 16);

    this.jwks = {
      keys: [
        {
          kty: 'RSA',
          alg: 'RS256',
          use: 'sig',
          kid,
          n: jwk.n,
          e: jwk.e,
        },
      ],
    };
  }

  @Get('.well-known/jwks.json')
  getJwks(): JwksDocument {
    return this.jwks;
  }
}
