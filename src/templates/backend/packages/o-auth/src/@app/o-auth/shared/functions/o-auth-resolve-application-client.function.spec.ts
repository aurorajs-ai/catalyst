import { OAuthClientGrantTypeEnum } from '@api/graphql';
import { InternalServerErrorException, Logger } from '@nestjs/common';
import { InvalidClientError, UnauthorizedClientError } from '../../flows/domain/errors';
import { type OAuthFindApplicationPort } from './o-auth-authenticate-application.function';
import { oAuthResolveApplicationClient } from './o-auth-resolve-application-client.function';

const APPLICATION_CODE = 'aurora';
const APPLICATION_SECRET = 'top-secret-12345';
const CLIENT_ID = 'cli-1111-1111-1111-111111111111';

const buildApplication = (overrides: Record<string, unknown> = {}) => ({
  id: 'app-1111-1111-1111-111111111111',
  code: APPLICATION_CODE,
  secret: APPLICATION_SECRET,
  clients: [{ id: CLIENT_ID, grantType: 'PASSWORD' }],
  ...overrides,
});

const buildFind = (impl: jest.Mock): OAuthFindApplicationPort => ({ main: impl });

const args = (overrides: Partial<Parameters<typeof oAuthResolveApplicationClient>[1]> = {}) => ({
  clientId: APPLICATION_CODE,
  clientSecret: APPLICATION_SECRET,
  grantType: OAuthClientGrantTypeEnum.PASSWORD,
  ...overrides,
});

describe('oAuthResolveApplicationClient', () => {
  it('resolves the single client matching the grant type', async () => {
    const findApplication = buildFind(jest.fn().mockResolvedValue(buildApplication()));

    const client = await oAuthResolveApplicationClient(findApplication, args());

    expect(client.id).toBe(CLIENT_ID);
  });

  it('queries the application by code with clients eager-loaded', async () => {
    const main = jest.fn().mockResolvedValue(buildApplication());
    await oAuthResolveApplicationClient(buildFind(main), args());

    expect(main).toHaveBeenCalledWith({
      where: { code: APPLICATION_CODE },
      include: [{ association: 'clients' }],
    });
  });

  it('throws InvalidClientError when the application is not found (repository throws)', async () => {
    const findApplication = buildFind(jest.fn().mockRejectedValue(new Error('NotFound')));

    await expect(oAuthResolveApplicationClient(findApplication, args())).rejects.toBeInstanceOf(
      InvalidClientError,
    );
  });

  it('throws InvalidClientError when the application secret mismatches', async () => {
    const findApplication = buildFind(
      jest.fn().mockResolvedValue(buildApplication({ secret: 'different' })),
    );

    await expect(oAuthResolveApplicationClient(findApplication, args())).rejects.toBeInstanceOf(
      InvalidClientError,
    );
  });

  it('throws UnauthorizedClientError when no client matches the grant type', async () => {
    const findApplication = buildFind(
      jest
        .fn()
        .mockResolvedValue(
          buildApplication({ clients: [{ id: 'x', grantType: 'REFRESH_TOKEN' }] }),
        ),
    );

    await expect(oAuthResolveApplicationClient(findApplication, args())).rejects.toBeInstanceOf(
      UnauthorizedClientError,
    );
  });

  it('throws UnauthorizedClientError when the application has no clients at all', async () => {
    const findApplication = buildFind(
      jest.fn().mockResolvedValue(buildApplication({ clients: [] })),
    );

    await expect(oAuthResolveApplicationClient(findApplication, args())).rejects.toBeInstanceOf(
      UnauthorizedClientError,
    );
  });

  it('throws InternalServerErrorException and logs when more than one client matches the grant', async () => {
    const errorSpy = jest.spyOn(Logger.prototype, 'error').mockImplementation(() => {});
    const findApplication = buildFind(
      jest.fn().mockResolvedValue(
        buildApplication({
          clients: [
            { id: 'cli-a', grantType: 'PASSWORD' },
            { id: 'cli-b', grantType: 'PASSWORD' },
          ],
        }),
      ),
    );

    await expect(oAuthResolveApplicationClient(findApplication, args())).rejects.toBeInstanceOf(
      InternalServerErrorException,
    );
    expect(errorSpy).toHaveBeenCalledWith(expect.stringContaining('ambiguous configuration'));

    errorSpy.mockRestore();
  });

  it('selects the REFRESH_TOKEN client when that grant is requested', async () => {
    const findApplication = buildFind(
      jest.fn().mockResolvedValue(
        buildApplication({
          clients: [
            { id: 'cli-pwd', grantType: 'PASSWORD' },
            { id: 'cli-ref', grantType: 'REFRESH_TOKEN' },
          ],
        }),
      ),
    );

    const client = await oAuthResolveApplicationClient(
      findApplication,
      args({ grantType: OAuthClientGrantTypeEnum.REFRESH_TOKEN }),
    );

    expect(client.id).toBe('cli-ref');
  });
});
