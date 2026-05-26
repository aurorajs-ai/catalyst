import {
  type OAuthCreateTokenInput,
  OAuthCredentialGrantTypeEnum,
  type OAuthTokens,
} from '@api/graphql';
import { OAuthCreateTokenHandler } from '@app/o-auth/flows/application/create-token/o-auth-create-token.handler';
import { Logger } from '@nestjs/common';
import { ConfigService } from '@nestjs/config';
import { Test, TestingModule } from '@nestjs/testing';
import type { Request } from 'express';
import { OAuthCreateTokenResolver } from './o-auth-create-token.resolver';

const DEFAULT_CLIENT_ID = 'aurora-frontend-cli-id';
const DEFAULT_CLIENT_SECRET = 'aurora-frontend-cli-secret';

const buildContext = (
  overrides: { ip?: string | null; userAgent?: string | null } = {},
): { req: Request } => ({
  req: {
    ip: overrides.ip ?? '127.0.0.1',
    headers: { 'user-agent': overrides.userAgent ?? 'jest/test' },
  } as unknown as Request,
});

const buildHandlerResponse = (overrides: Partial<Record<string, unknown>> = {}) => ({
  access_token: 'header.payload.signature',
  refresh_token: 'opaque-refresh-token',
  token_type: 'Bearer' as const,
  expires_in: 3600,
  ...overrides,
});

describe('OAuthCreateTokenResolver (transport — pure mapping)', () => {
  let resolver: OAuthCreateTokenResolver;
  let handler: { main: jest.Mock };
  let configService: { get: jest.Mock };

  const buildModule = async (
    env: Record<string, string | undefined> = {
      OAUTH_DEFAULT_GRAPHQL_CLIENT_ID: DEFAULT_CLIENT_ID,
      OAUTH_DEFAULT_GRAPHQL_CLIENT_SECRET: DEFAULT_CLIENT_SECRET,
    },
  ): Promise<void> => {
    handler = { main: jest.fn().mockResolvedValue(buildHandlerResponse()) };
    configService = { get: jest.fn((key: string) => env[key]) };

    const module: TestingModule = await Test.createTestingModule({
      providers: [
        OAuthCreateTokenResolver,
        { provide: OAuthCreateTokenHandler, useValue: handler },
        { provide: ConfigService, useValue: configService },
      ],
    }).compile();

    resolver = module.get(OAuthCreateTokenResolver);
  };

  describe('boot-time soft check', () => {
    let warnSpy: jest.SpyInstance;

    beforeEach(() => {
      warnSpy = jest.spyOn(Logger.prototype, 'warn').mockImplementation(() => {});
    });

    afterEach(() => {
      warnSpy.mockRestore();
    });

    it('does NOT warn when both env vars are configured', async () => {
      await buildModule();
      expect(warnSpy).not.toHaveBeenCalled();
    });

    it('warns (without throwing) when OAUTH_DEFAULT_GRAPHQL_CLIENT_ID is missing', async () => {
      await buildModule({ OAUTH_DEFAULT_GRAPHQL_CLIENT_SECRET: DEFAULT_CLIENT_SECRET });
      expect(warnSpy).toHaveBeenCalledWith(
        expect.stringContaining('OAUTH_DEFAULT_GRAPHQL_CLIENT_ID'),
      );
    });

    it('warns (without throwing) when OAUTH_DEFAULT_GRAPHQL_CLIENT_SECRET is missing', async () => {
      await buildModule({ OAUTH_DEFAULT_GRAPHQL_CLIENT_ID: DEFAULT_CLIENT_ID });
      expect(warnSpy).toHaveBeenCalledWith(
        expect.stringContaining('OAUTH_DEFAULT_GRAPHQL_CLIENT_SECRET'),
      );
    });
  });

  describe('payload mapping', () => {
    it('maps PASSWORD payload to canonical OAuthCreateTokenInput with the default client', async () => {
      await buildModule();

      await resolver.oAuthCreateToken(
        {
          grantType: OAuthCredentialGrantTypeEnum.PASSWORD,
          username: 'carlos',
          password: 'hunter2',
        },
        buildContext(),
      );

      expect(handler.main).toHaveBeenCalledTimes(1);
      expect(handler.main).toHaveBeenCalledWith({
        grantType: 'PASSWORD',
        rawGrantType: 'PASSWORD',
        clientId: DEFAULT_CLIENT_ID,
        clientSecret: DEFAULT_CLIENT_SECRET,
        username: 'carlos',
        password: 'hunter2',
        refreshToken: undefined,
        ipAddress: '127.0.0.1',
        userAgent: 'jest/test',
      });
    });

    it('maps REFRESH_TOKEN payload to canonical OAuthCreateTokenInput', async () => {
      await buildModule();

      await resolver.oAuthCreateToken(
        {
          grantType: OAuthCredentialGrantTypeEnum.REFRESH_TOKEN,
          refreshToken: 'opaque-current-refresh',
        },
        buildContext(),
      );

      expect(handler.main).toHaveBeenCalledWith(
        expect.objectContaining({
          grantType: 'REFRESH_TOKEN',
          clientId: DEFAULT_CLIENT_ID,
          clientSecret: DEFAULT_CLIENT_SECRET,
          refreshToken: 'opaque-current-refresh',
        }),
      );
    });

    it('maps AUTHORIZATION_CODE payload to UNSUPPORTED for the handler to reject', async () => {
      await buildModule();

      await resolver.oAuthCreateToken(
        {
          grantType: OAuthCredentialGrantTypeEnum.AUTHORIZATION_CODE,
        } as OAuthCreateTokenInput,
        buildContext(),
      );

      expect(handler.main).toHaveBeenCalledWith(
        expect.objectContaining({
          grantType: 'UNSUPPORTED',
          rawGrantType: 'AUTHORIZATION_CODE',
        }),
      );
    });

    it('forwards EMPTY client credentials when env is unconfigured (handler raises InvalidClient)', async () => {
      await buildModule({});

      await resolver.oAuthCreateToken(
        {
          grantType: OAuthCredentialGrantTypeEnum.PASSWORD,
          username: 'carlos',
          password: 'hunter2',
        },
        buildContext(),
      );

      expect(handler.main).toHaveBeenCalledWith(
        expect.objectContaining({ clientId: '', clientSecret: '' }),
      );
    });
  });

  describe('response mapping', () => {
    it('maps snake_case OAuthCreateTokenResponse into camelCase Credentials', async () => {
      await buildModule();
      handler.main.mockResolvedValueOnce(
        buildHandlerResponse({
          access_token: 'aaa.bbb.ccc',
          refresh_token: 'refresh-xyz',
          token_type: 'Bearer',
          expires_in: 7200,
        }),
      );

      const result: OAuthTokens = await resolver.oAuthCreateToken(
        {
          grantType: OAuthCredentialGrantTypeEnum.PASSWORD,
          username: 'carlos',
          password: 'hunter2',
        },
        buildContext(),
      );

      expect(result).toEqual({
        accessToken: 'aaa.bbb.ccc',
        refreshToken: 'refresh-xyz',
        tokenType: 'Bearer',
        expiresIn: 7200,
      });
    });
  });

  describe('request context extraction', () => {
    it('passes null ipAddress and userAgent when req has neither', async () => {
      await buildModule();

      await resolver.oAuthCreateToken(
        {
          grantType: OAuthCredentialGrantTypeEnum.PASSWORD,
          username: 'carlos',
          password: 'hunter2',
        },
        { req: { headers: {} } as unknown as Request },
      );

      expect(handler.main).toHaveBeenCalledWith(
        expect.objectContaining({ ipAddress: null, userAgent: null }),
      );
    });

    it('passes through ipAddress and userAgent when present', async () => {
      await buildModule();

      await resolver.oAuthCreateToken(
        {
          grantType: OAuthCredentialGrantTypeEnum.PASSWORD,
          username: 'carlos',
          password: 'hunter2',
        },
        buildContext({ ip: '203.0.113.42', userAgent: 'Mozilla/5.0' }),
      );

      expect(handler.main).toHaveBeenCalledWith(
        expect.objectContaining({ ipAddress: '203.0.113.42', userAgent: 'Mozilla/5.0' }),
      );
    });
  });
});
