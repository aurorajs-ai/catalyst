import { Injectable } from '@nestjs/common';
import { ConfigService } from '@nestjs/config';
import { randomBytes, timingSafeEqual } from 'node:crypto';
import { InvalidTokenError } from '../../domain/errors/index.js';

/** Header the loopback call of a package (the MCP `query_resource` tool) carries its secret in. */
export const INTERNAL_CALL_HEADER = 'x-aurora-internal-call';

const GRAPHQL_PATH = '/graphql';

const normalizePath = (path: string): string => {
  const trimmed = path.replace(/\/+$/, '');
  return trimmed === '' ? '/' : trimmed;
};

/**
 * Least privilege for the credential a third party holds: a token whose `aud` is the MCP resource
 * (`MCP_RESOURCE_URL`) is accepted only at the MCP endpoint and at the internal loopback call to
 * `/graphql` made by the MCP tools, recognised by a per-process random secret. Everywhere else
 * (GraphQL, REST, WebSocket handshake, impersonation) it is refused as an invalid token.
 *
 * Owned here, not in the `mcp` package, because `authentication` ships in every project and must
 * not import an optional package (HR-MODGRAPH-001): `mcp` imports this service to read the secret
 * it must send. The service only reads the env var; undeclared, it confines nothing.
 */
@Injectable()
export class AudienceConfinementService {
  private readonly confined: { audience: string; path: string | null } | null;
  private readonly secret = randomBytes(32).toString('hex');

  constructor(configService: ConfigService) {
    const audience = configService.get<string>('MCP_RESOURCE_URL')?.trim() ?? '';
    if (audience === '') {
      this.confined = null;
      return;
    }
    let path: string | null = null;
    try {
      path = normalizePath(new URL(audience).pathname);
    } catch {
      // Unparseable: no path is the MCP endpoint, so the audience is refused everywhere (fails
      // closed). `McpModule` fails the boot on the same value.
    }
    this.confined = { audience, path };
  }

  /** The header (name and value) an internal loopback call sends. Never log or return the value. */
  get internalCallHeader(): { name: string; value: string } {
    return { name: INTERNAL_CALL_HEADER, value: this.secret };
  }

  /** `path` is the request pathname, absent where there is no HTTP route (WebSocket handshake). */
  assertAllowed(input: {
    audience: string | null;
    path?: string;
    internalSecret?: string | string[];
  }): void {
    if (!this.confined || input.audience !== this.confined.audience) return;

    if (input.path !== undefined) {
      const path = normalizePath(input.path);
      if (path === this.confined.path) return;
      if (path === GRAPHQL_PATH && this.isInternalSecret(input.internalSecret)) return;
    }
    throw new InvalidTokenError('The access token is not valid for this resource.');
  }

  private isInternalSecret(presented: string | string[] | undefined): boolean {
    if (typeof presented !== 'string') return false;
    const expected = Buffer.from(this.secret);
    const received = Buffer.from(presented);
    return received.length === expected.length && timingSafeEqual(received, expected);
  }
}
