import { Test, TestingModule } from '@nestjs/testing';
import type { Mock } from 'vitest';
import {
  InvalidClientError,
  InvalidRequestError,
  UnsupportedGrantTypeError,
} from '../../domain/errors/index.js';
import { OAuthCreateTokenHandler } from './o-auth-create-token.handler.js';
import { OAuthCreateTokenAuthorizationCodeService } from './services/o-auth-create-token-authorization-code.service.js';
import { OAuthCreateTokenClientCredentialsService } from './services/o-auth-create-token-client-credentials.service.js';
import { OAuthCreateTokenRefreshService } from './services/o-auth-create-token-refresh.service.js';

const buildResponse = () => ({
  access_token: 'header.payload.signature',
  refresh_token: 'opaque-refresh',
  token_type: 'Bearer' as const,
  expires_in: 3600,
});

const CTX = {
  clientId: 'cli-1',
  clientSecret: 'sec-1' as string | null,
  clientAuthMethod: 'basic' as 'basic' | 'none',
  ipAddress: '127.0.0.1' as string | null,
  userAgent: 'jest/test' as string | null,
};

describe('OAuthCreateTokenHandler (composite)', () => {
  let handler: OAuthCreateTokenHandler;
  let refreshService: { main: Mock };
  let authCodeService: { main: Mock };
  let clientCredentialsService: { main: Mock };

  beforeEach(async () => {
    refreshService = { main: vi.fn().mockResolvedValue(buildResponse()) };
    authCodeService = { main: vi.fn().mockResolvedValue(buildResponse()) };
    clientCredentialsService = { main: vi.fn().mockResolvedValue(buildResponse()) };

    const module: TestingModule = await Test.createTestingModule({
      providers: [
        OAuthCreateTokenHandler,
        { provide: OAuthCreateTokenRefreshService, useValue: refreshService },
        { provide: OAuthCreateTokenAuthorizationCodeService, useValue: authCodeService },
        {
          provide: OAuthCreateTokenClientCredentialsService,
          useValue: clientCredentialsService,
        },
      ],
    }).compile();

    handler = module.get(OAuthCreateTokenHandler);
  });

  describe('client identification', () => {
    it('throws InvalidClientError when clientId is empty', async () => {
      await expect(
        handler.main({
          grantType: 'REFRESH_TOKEN',
          ...CTX,
          clientId: '',
          refreshToken: 'opaque-current',
        }),
      ).rejects.toBeInstanceOf(InvalidClientError);
      expect(refreshService.main).not.toHaveBeenCalled();
      expect(authCodeService.main).not.toHaveBeenCalled();
    });

    it('does NOT reject an empty client secret: a public client has none (RFC 6749 §2.3.1)', async () => {
      await handler.main({
        grantType: 'REFRESH_TOKEN',
        ...CTX,
        clientSecret: null,
        clientAuthMethod: 'none',
        refreshToken: 'opaque-current',
      });

      expect(refreshService.main).toHaveBeenCalledTimes(1);
    });
  });

  describe('PASSWORD grant', () => {
    it('is not dispatched: the transport maps it to UNSUPPORTED and the handler rejects it', async () => {
      await expect(
        handler.main({ grantType: 'UNSUPPORTED', rawGrantType: 'password', ...CTX }),
      ).rejects.toBeInstanceOf(UnsupportedGrantTypeError);
      expect(refreshService.main).not.toHaveBeenCalled();
      expect(authCodeService.main).not.toHaveBeenCalled();
    });
  });

  describe('REFRESH_TOKEN dispatch', () => {
    it('forwards the canonical input to the refresh sub-handler', async () => {
      await handler.main({
        grantType: 'REFRESH_TOKEN',
        ...CTX,
        refreshToken: 'opaque-current',
      });

      expect(refreshService.main).toHaveBeenCalledTimes(1);
      expect(refreshService.main).toHaveBeenCalledWith({
        clientId: 'cli-1',
        clientSecret: 'sec-1',
        clientAuthMethod: 'basic',
        refreshToken: 'opaque-current',
        ipAddress: '127.0.0.1',
        userAgent: 'jest/test',
      });
    });

    it('forwards the resource indicator to the refresh sub-handler', async () => {
      await handler.main({
        grantType: 'REFRESH_TOKEN',
        ...CTX,
        refreshToken: 'opaque-current',
        resource: 'https://erp.example/mcp',
      });

      expect(refreshService.main).toHaveBeenCalledWith(
        expect.objectContaining({ resource: 'https://erp.example/mcp' }),
      );
    });

    it('throws InvalidRequestError when refreshToken is missing', async () => {
      await expect(handler.main({ grantType: 'REFRESH_TOKEN', ...CTX })).rejects.toBeInstanceOf(
        InvalidRequestError,
      );
      expect(refreshService.main).not.toHaveBeenCalled();
    });

    it('throws InvalidRequestError when refreshToken is whitespace-only', async () => {
      await expect(
        handler.main({ grantType: 'REFRESH_TOKEN', ...CTX, refreshToken: '   ' }),
      ).rejects.toBeInstanceOf(InvalidRequestError);
    });
  });

  describe('AUTHORIZATION_CODE dispatch', () => {
    const AUTH_CODE_INPUT = {
      code: 'auth-code-abc',
      redirectUri: 'https://client.example.com/callback',
      codeVerifier: 'dBjftJeZ4CVP-mB92K27uhbUJU1p1r_wW1gFWFOEjXk',
    };

    it('forwards the canonical input to the authorization-code sub-service', async () => {
      await handler.main({
        grantType: 'AUTHORIZATION_CODE',
        ...CTX,
        ...AUTH_CODE_INPUT,
      });

      expect(authCodeService.main).toHaveBeenCalledTimes(1);
      expect(authCodeService.main).toHaveBeenCalledWith({
        clientId: 'cli-1',
        clientSecret: 'sec-1',
        clientAuthMethod: 'basic',
        code: 'auth-code-abc',
        redirectUri: 'https://client.example.com/callback',
        codeVerifier: 'dBjftJeZ4CVP-mB92K27uhbUJU1p1r_wW1gFWFOEjXk',
        ipAddress: '127.0.0.1',
        userAgent: 'jest/test',
      });
      expect(refreshService.main).not.toHaveBeenCalled();
    });

    it('forwards the resource indicator to the authorization-code sub-service', async () => {
      await handler.main({
        grantType: 'AUTHORIZATION_CODE',
        ...CTX,
        ...AUTH_CODE_INPUT,
        resource: 'https://erp.example/mcp',
      });

      expect(authCodeService.main).toHaveBeenCalledWith(
        expect.objectContaining({ resource: 'https://erp.example/mcp' }),
      );
    });

    it('returns whatever the sub-service returns', async () => {
      authCodeService.main.mockResolvedValueOnce({
        access_token: 'AC-token',
        refresh_token: 'AC-refresh',
        token_type: 'Bearer',
        expires_in: 600,
      });

      const result = await handler.main({
        grantType: 'AUTHORIZATION_CODE',
        ...CTX,
        ...AUTH_CODE_INPUT,
      });

      expect(result).toEqual({
        access_token: 'AC-token',
        refresh_token: 'AC-refresh',
        token_type: 'Bearer',
        expires_in: 600,
      });
    });

    it('throws InvalidRequestError when code is missing', async () => {
      await expect(
        handler.main({
          grantType: 'AUTHORIZATION_CODE',
          ...CTX,
          redirectUri: 'https://client.example.com/callback',
          codeVerifier: 'verifier',
        }),
      ).rejects.toBeInstanceOf(InvalidRequestError);
      expect(authCodeService.main).not.toHaveBeenCalled();
    });

    it('throws InvalidRequestError when redirectUri is missing', async () => {
      await expect(
        handler.main({ grantType: 'AUTHORIZATION_CODE', ...CTX, code: 'abc', codeVerifier: 'v' }),
      ).rejects.toBeInstanceOf(InvalidRequestError);
      expect(authCodeService.main).not.toHaveBeenCalled();
    });

    it('throws InvalidRequestError when codeVerifier is missing', async () => {
      await expect(
        handler.main({
          grantType: 'AUTHORIZATION_CODE',
          ...CTX,
          code: 'abc',
          redirectUri: 'https://client.example.com/callback',
        }),
      ).rejects.toBeInstanceOf(InvalidRequestError);
      expect(authCodeService.main).not.toHaveBeenCalled();
    });
  });

  describe('CLIENT_CREDENTIALS dispatch', () => {
    it('calls the client credentials service with the client identification and request metadata only', async () => {
      const response = { access_token: 'a.b.c', token_type: 'Bearer' as const, expires_in: 3600 };
      clientCredentialsService.main.mockResolvedValue(response);

      const result = await handler.main({
        grantType: 'CLIENT_CREDENTIALS',
        ...CTX,
        // Stray grant parameters must not leak into the service input.
        refreshToken: 'opaque-current',
        code: 'abc',
      });

      expect(clientCredentialsService.main).toHaveBeenCalledTimes(1);
      expect(clientCredentialsService.main).toHaveBeenCalledWith({
        clientId: 'cli-1',
        clientSecret: 'sec-1',
        clientAuthMethod: 'basic',
        ipAddress: '127.0.0.1',
        userAgent: 'jest/test',
      });
      expect(result).toBe(response);
    });

    it('does not call the refresh or authorization-code services', async () => {
      await handler.main({ grantType: 'CLIENT_CREDENTIALS', ...CTX });

      expect(refreshService.main).not.toHaveBeenCalled();
      expect(authCodeService.main).not.toHaveBeenCalled();
    });

    it('requires no grant-specific parameter', async () => {
      await expect(
        handler.main({ grantType: 'CLIENT_CREDENTIALS', ...CTX }),
      ).resolves.toBeDefined();
    });

    it('still rejects an empty clientId with InvalidClientError before dispatching', async () => {
      await expect(
        handler.main({ grantType: 'CLIENT_CREDENTIALS', ...CTX, clientId: '' }),
      ).rejects.toBeInstanceOf(InvalidClientError);
      expect(clientCredentialsService.main).not.toHaveBeenCalled();
    });

    it('is not dispatched by the other grants', async () => {
      await handler.main({ grantType: 'REFRESH_TOKEN', ...CTX, refreshToken: 'opaque-current' });

      expect(clientCredentialsService.main).not.toHaveBeenCalled();
    });
  });

  describe('UNSUPPORTED dispatch', () => {
    it('throws UnsupportedGrantTypeError and invokes no sub-handler', async () => {
      await expect(
        handler.main({
          grantType: 'UNSUPPORTED',
          rawGrantType: 'urn:ietf:params:oauth:grant-type:device_code',
          ...CTX,
        }),
      ).rejects.toBeInstanceOf(UnsupportedGrantTypeError);
      expect(refreshService.main).not.toHaveBeenCalled();
      expect(authCodeService.main).not.toHaveBeenCalled();
      expect(clientCredentialsService.main).not.toHaveBeenCalled();
    });
  });
});
