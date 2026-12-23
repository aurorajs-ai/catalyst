import { expect } from 'chai';
import { readFileSync } from 'node:fs';
import { fileURLToPath } from 'node:url';

import {
  authenticationComposition,
  generateAuthenticationComposition,
  generateBackendComposition,
} from '../../../src/generator/domain/backend-composition.ts';
import {
  type PackageManifest,
  parsePackageManifests,
} from '../../../src/generator/domain/package-manifest.ts';

const COMPOSITION_FILE = 'src/@config/authentication/authentication.composition.ts';

const HEADER = `/**
 * @aurora-catalyst-generated
 * @source blueprint/packages
 *
 * Composed from the installed package manifests on every render; it has no developer counterpart.
 */
`;

const WITH_IDENTITY = `${HEADER}import {
  AuthenticationJwtGuard,
  AuthorizationPermissionsGuard,
} from '@aurora/modules/authentication/infrastructure/guards/index.js';
import { Provider } from '@nestjs/common';

/**
 * Guards behind \`@Auth\`: \`identity\` is installed, so the JWT and permissions guards protect every
 * endpoint. Read by \`@aurora/decorators/auth.decorator.ts\`.
 */
export const authenticationGuards = [AuthenticationJwtGuard, AuthorizationPermissionsGuard];

/**
 * Local defaults of \`AuthenticationModule\`: none. \`identity\` binds the real \`ACCOUNT_LOADER\`,
 * \`ACCESS_TOKEN_STATE_READER\` and \`BROWSER_SESSION_RESOLVER\` through \`BridgesModule\`, and a
 * provider declared inside the module would shadow the global one. Spread by
 * \`authentication.module.ts\`, which stays a leaf (HR-MODGRAPH-001).
 */
export const authenticationLocalProviders: Provider[] = [];
`;

const WITHOUT_IDENTITY = `${HEADER}import {
  ACCESS_TOKEN_STATE_READER,
  ACCOUNT_LOADER,
  BROWSER_SESSION_RESOLVER,
} from '@aurora/modules/authentication/domain/ports/index.js';
import { AnonymousAccountLoaderAdapter } from '@aurora/modules/authentication/infrastructure/strategies/local-provider/anonymous-account-loader.adapter.js';
import { NullAccessTokenStateReaderAdapter } from '@aurora/modules/authentication/infrastructure/strategies/local-provider/null-access-token-state-reader.adapter.js';
import { NullBrowserSessionResolverAdapter } from '@aurora/modules/authentication/infrastructure/strategies/local-provider/null-browser-session-resolver.adapter.js';
import {
  AuthenticationDisabledAdapterGuard,
  AuthorizationDisabledAdapterGuard,
} from '@aurorajs.dev/core-back';
import { Provider } from '@nestjs/common';

/**
 * Guards behind \`@Auth\`: \`identity\` is not installed, so both guards are the disabled ones and
 * every endpoint is open. Read by \`@aurora/decorators/auth.decorator.ts\`.
 */
export const authenticationGuards = [
  AuthenticationDisabledAdapterGuard,
  AuthorizationDisabledAdapterGuard,
];

/**
 * Local defaults of \`AuthenticationModule\`: an anonymous account loader, a null access-token
 * state reader that fails closed (the scaffold has no access-token table) and a null browser-session
 * resolver, so no cookie authenticates. Spread by \`authentication.module.ts\`, which stays a leaf
 * (HR-MODGRAPH-001).
 */
export const authenticationLocalProviders: Provider[] = [
  AnonymousAccountLoaderAdapter,
  { provide: ACCOUNT_LOADER, useExisting: AnonymousAccountLoaderAdapter },
  NullAccessTokenStateReaderAdapter,
  { provide: ACCESS_TOKEN_STATE_READER, useExisting: NullAccessTokenStateReaderAdapter },
  NullBrowserSessionResolverAdapter,
  { provide: BROWSER_SESSION_RESOLVER, useExisting: NullBrowserSessionResolverAdapter },
];
`;

function manifest(name: string): PackageManifest {
  const [parsed] = parsePackageManifests([
    { content: { kind: 'framework', label: name, name }, file: `blueprint/packages/${name}.yaml` },
  ]);

  return parsed;
}

const repositoryFile = (relative: string): string =>
  readFileSync(fileURLToPath(new URL(`../../../../../${relative}`, import.meta.url)), 'utf8');

describe('authentication composition point', () => {
  describe('with identity in the set', () => {
    it('selects the JWT and permissions guards and no local defaults', () => {
      expect(generateAuthenticationComposition([manifest('identity')])).to.equal(WITH_IDENTITY);
    });

    it('does so whatever else the set holds', () => {
      expect(
        generateAuthenticationComposition([manifest('reporting'), manifest('identity')]),
      ).to.equal(WITH_IDENTITY);
    });
  });

  describe('without identity in the set', () => {
    it('keeps the disabled guards and the anonymous and null defaults for the empty set', () => {
      expect(generateAuthenticationComposition([])).to.equal(WITHOUT_IDENTITY);
    });

    it('keeps them for a set that holds other packages', () => {
      expect(generateAuthenticationComposition([manifest('reporting')])).to.equal(
        WITHOUT_IDENTITY,
      );
    });
  });

  it('is one of the generated backend composition files', () => {
    expect(generateBackendComposition([manifest('identity')])[COMPOSITION_FILE]).to.equal(
      WITH_IDENTITY,
    );
    expect(generateBackendComposition([])[COMPOSITION_FILE]).to.equal(WITHOUT_IDENTITY);
  });

  it('renders either variant straight from the flag, for the installer that has no manifest', () => {
    expect(authenticationComposition(true)).to.equal(WITH_IDENTITY);
    expect(authenticationComposition(false)).to.equal(WITHOUT_IDENTITY);
  });

  describe('the committed files', () => {
    it('the monorepo backend, which carries identity, holds the identity variant', () => {
      expect(repositoryFile(`backend/${COMPOSITION_FILE}`)).to.equal(WITH_IDENTITY);
    });

    it('the scaffold the packager mirrors holds the variant without identity', () => {
      expect(
        repositoryFile(`packages/cli/src/templates/backend/application/${COMPOSITION_FILE}`),
      ).to.equal(WITHOUT_IDENTITY);
    });
  });
});
