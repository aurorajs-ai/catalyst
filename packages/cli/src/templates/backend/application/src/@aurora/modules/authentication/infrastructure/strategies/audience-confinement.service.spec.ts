import { ConfigService } from '@nestjs/config';
import { InvalidTokenError } from '../../domain/errors/index.js';
import { AudienceConfinementService } from './audience-confinement.service.js';

const MCP_URL = 'https://erp.example/mcp';

const build = (resourceUrl: string | undefined): AudienceConfinementService =>
  new AudienceConfinementService({
    get: (key: string) => (key === 'MCP_RESOURCE_URL' ? resourceUrl : undefined),
  } as unknown as ConfigService);

describe('AudienceConfinementService', () => {
  describe('MCP_RESOURCE_URL declared', () => {
    const service = build(MCP_URL);

    it('refuses the MCP audience on a route that is neither the MCP endpoint nor an internal call', () => {
      expect(() => service.assertAllowed({ audience: MCP_URL, path: '/graphql' })).toThrow(
        InvalidTokenError,
      );
    });

    it('refuses the MCP audience when there is no request path (WebSocket handshake)', () => {
      expect(() => service.assertAllowed({ audience: MCP_URL })).toThrow(InvalidTokenError);
    });

    it('refuses the MCP audience on /graphql with a wrong secret', () => {
      expect(() =>
        service.assertAllowed({ audience: MCP_URL, path: '/graphql', internalSecret: 'nope' }),
      ).toThrow(InvalidTokenError);
    });

    it('refuses the MCP audience on /graphql with a secret of the right length but other value', () => {
      const wrong = 'x'.repeat(service.internalCallHeader.value.length);
      expect(() =>
        service.assertAllowed({ audience: MCP_URL, path: '/graphql', internalSecret: wrong }),
      ).toThrow(InvalidTokenError);
    });

    it('refuses a repeated secret header (array) even when one value is right', () => {
      expect(() =>
        service.assertAllowed({
          audience: MCP_URL,
          path: '/graphql',
          internalSecret: [service.internalCallHeader.value, 'x'],
        }),
      ).toThrow(InvalidTokenError);
    });

    it('accepts the MCP audience on /graphql with the process secret', () => {
      expect(() =>
        service.assertAllowed({
          audience: MCP_URL,
          path: '/graphql',
          internalSecret: service.internalCallHeader.value,
        }),
      ).not.toThrow();
    });

    it('refuses the process secret on a route other than /graphql', () => {
      expect(() =>
        service.assertAllowed({
          audience: MCP_URL,
          path: '/api/iam/accounts',
          internalSecret: service.internalCallHeader.value,
        }),
      ).toThrow(InvalidTokenError);
    });

    it('accepts the MCP audience at the MCP endpoint, with or without a trailing slash', () => {
      expect(() => service.assertAllowed({ audience: MCP_URL, path: '/mcp' })).not.toThrow();
      expect(() => service.assertAllowed({ audience: MCP_URL, path: '/mcp/' })).not.toThrow();
    });

    it('does not accept a path that merely starts with the MCP path', () => {
      expect(() => service.assertAllowed({ audience: MCP_URL, path: '/mcp/other' })).toThrow(
        InvalidTokenError,
      );
    });

    it('leaves a token of another audience (the SPA) untouched everywhere', () => {
      for (const audience of ['HUB', null]) {
        expect(() => service.assertAllowed({ audience, path: '/graphql' })).not.toThrow();
        expect(() => service.assertAllowed({ audience })).not.toThrow();
      }
    });

    it('generates the secret once per instance, 64 hex characters, different per instance', () => {
      const header = service.internalCallHeader;
      expect(header.value).toMatch(/^[0-9a-f]{64}$/);
      expect(service.internalCallHeader.value).toBe(header.value);
      expect(build(MCP_URL).internalCallHeader.value).not.toBe(header.value);
    });
  });

  describe('MCP_RESOURCE_URL undeclared', () => {
    it.each([undefined, '', '   '])('changes nothing (%j)', (value) => {
      const service = build(value);
      expect(() => service.assertAllowed({ audience: MCP_URL, path: '/graphql' })).not.toThrow();
      expect(() => service.assertAllowed({ audience: 'HUB' })).not.toThrow();
    });
  });
});
