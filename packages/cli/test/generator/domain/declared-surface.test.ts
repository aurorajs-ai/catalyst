/**
 * Defect E (harden-generator-emission-contract, design.md D11): a module can
 * exclude its own GraphQL SDL via `excludedFiles` and hand-declare its
 * types (`o-auth/credential` excludes `o-auth-credential.graphql` and
 * hand-declares `OAuthCreateCredentialInput`). Other emitted files still
 * import that type from `@api/graphql` — the generator must report this as
 * a declared-surface obligation, not abort and not skip the import.
 */

import { expect } from 'chai';

import { findDeclaredSurfaceObligations } from '../../../src/generator/domain/declared-surface.js';

const RENDERED_SERVICE = `
import { Injectable } from '@nestjs/common';
import { OAuthCredential, OAuthCreateCredentialInput } from '@api/graphql';

@Injectable()
export class OAuthCreateCredentialService {}
`;

describe('findDeclaredSurfaceObligations', () => {
  it('(a) reports the module, excluded artifact, importing file and type when the SDL is excluded', () => {
    const obligations = findDeclaredSurfaceObligations({
      boundedContextName: 'o-auth',
      contents: RENDERED_SERVICE,
      enumPropertyNames: [],
      excludedFiles: ['src/@api/o-auth/credential/graphql/o-auth-credential.graphql'],
      importingFile: 'backend/src/@app/o-auth/credential/application/create/o-auth-create-credential.service.ts',
      moduleName: 'credential',
      moduleNames: 'credentials',
    });

    expect(obligations).to.have.length(2);
    expect(obligations).to.deep.include({
      boundedContextName: 'o-auth',
      excludedArtifact: 'src/@api/o-auth/credential/graphql/o-auth-credential.graphql',
      importedType: 'OAuthCredential',
      importingFile: 'backend/src/@app/o-auth/credential/application/create/o-auth-create-credential.service.ts',
      moduleName: 'credential',
    });
    expect(obligations).to.deep.include({
      boundedContextName: 'o-auth',
      excludedArtifact: 'src/@api/o-auth/credential/graphql/o-auth-credential.graphql',
      importedType: 'OAuthCreateCredentialInput',
      importingFile: 'backend/src/@app/o-auth/credential/application/create/o-auth-create-credential.service.ts',
      moduleName: 'credential',
    });
  });

  it('(b) reports nothing when the SDL is NOT excluded — the common case', () => {
    const obligations = findDeclaredSurfaceObligations({
      boundedContextName: 'o-auth',
      contents: RENDERED_SERVICE,
      enumPropertyNames: [],
      excludedFiles: [],
      importingFile: 'backend/src/@app/o-auth/credential/application/create/o-auth-create-credential.service.ts',
      moduleName: 'credential',
      moduleNames: 'credentials',
    });

    expect(obligations).to.deep.equal([]);
  });

  it('does not misfire on a type belonging to a different bounded context/module', () => {
    const contents = `import { IamUser } from '@api/graphql';\n`;

    const obligations = findDeclaredSurfaceObligations({
      boundedContextName: 'o-auth',
      contents,
      enumPropertyNames: [],
      excludedFiles: ['src/@api/o-auth/credential/graphql/o-auth-credential.graphql'],
      importingFile: 'backend/src/@app/o-auth/credential/application/create/o-auth-create-credential.service.ts',
      moduleName: 'credential',
      moduleNames: 'credentials',
    });

    expect(obligations).to.deep.equal([]);
  });

  describe('(Judgment Day round 1, confirmed warning) belongsToModule mis-attribution — composite pivot names', () => {
    // Real measured shape: `o-auth/application.module.yaml` declares an m2m
    // to `o-auth/client` whose pivot aggregate is `OAuthApplicationClient`,
    // owned by the PIVOT module `o-auth/application-client` — neither
    // `application` nor `client` alone. A loose `.includes(modPascal)`
    // check matched 'client' (and, unreported until now, also 'application')
    // purely because that substring appears later in the composite name.
    const contents = `import { OAuthApplicationClient } from '@api/graphql';\n`;

    it('does NOT attribute the pivot type to the "client" half of its own composite name', () => {
      const obligations = findDeclaredSurfaceObligations({
        boundedContextName: 'o-auth',
        contents,
        enumPropertyNames: [],
        excludedFiles: ['src/@api/o-auth/client/graphql/o-auth-client.graphql'],
        importingFile: 'backend/src/@app/o-auth/client/some.service.ts',
        moduleName: 'client',
        moduleNames: 'clients',
      });

      expect(obligations).to.deep.equal([]);
    });

    it('does NOT attribute the pivot type to the "application" half of its own composite name', () => {
      const obligations = findDeclaredSurfaceObligations({
        boundedContextName: 'o-auth',
        contents,
        enumPropertyNames: [],
        excludedFiles: ['src/@api/o-auth/application/graphql/o-auth-application.graphql'],
        importingFile: 'backend/src/@app/o-auth/application/some.service.ts',
        moduleName: 'application',
        moduleNames: 'applications',
      });

      expect(obligations).to.deep.equal([]);
    });

    it('(complementary) DOES attribute the pivot type to its own PIVOT module', () => {
      const obligations = findDeclaredSurfaceObligations({
        boundedContextName: 'o-auth',
        contents,
        enumPropertyNames: [],
        excludedFiles: [
          'src/@api/o-auth/application-client/graphql/o-auth-application-client.graphql',
        ],
        importingFile: 'backend/src/@app/o-auth/application-client/some.service.ts',
        moduleName: 'application-client',
        moduleNames: 'applications-clients',
      });

      expect(obligations).to.have.length(1);
      expect(obligations[0].importedType).to.equal('OAuthApplicationClient');
    });
  });

  // Judgment Day round 2, finding 9: the enum shape was the ONE branch left
  // matching loosely (`startsWith(bcMod) && endsWith('Enum')`), so the same
  // composite-name false positive the five exact shapes had already closed
  // survived there. The SDL template emits exactly
  // `<Bc><Mod><PascalProp>Enum` for each of the module's OWN enum
  // properties — so that is what the check compares against.
  describe('enum shape — anchored to the module\'s OWN enum properties', () => {
    const contents = `import { OAuthApplicationClientGrantTypeEnum } from '@api/graphql';\n`;

    it('does NOT attribute the pivot\'s enum to the "application" half of its composite name', () => {
      const obligations = findDeclaredSurfaceObligations({
        boundedContextName: 'o-auth',
        contents,
        // `o-auth/application` has enum properties of its own, none of them `grantType`.
        enumPropertyNames: ['status'],
        excludedFiles: ['src/@api/o-auth/application/graphql/o-auth-application.graphql'],
        importingFile: 'backend/src/@app/o-auth/application/some.service.ts',
        moduleName: 'application',
        moduleNames: 'applications',
      });

      expect(obligations).to.deep.equal([]);
    });

    it('(complementary) DOES attribute it to the pivot module that declares the property', () => {
      const obligations = findDeclaredSurfaceObligations({
        boundedContextName: 'o-auth',
        contents,
        enumPropertyNames: ['grantType'],
        excludedFiles: [
          'src/@api/o-auth/application-client/graphql/o-auth-application-client.graphql',
        ],
        importingFile: 'backend/src/@app/o-auth/application-client/some.service.ts',
        moduleName: 'application-client',
        moduleNames: 'applications-clients',
      });

      expect(obligations).to.have.length(1);
      expect(obligations[0].importedType).to.equal(
        'OAuthApplicationClientGrantTypeEnum',
      );
    });

    it('a module with NO enum properties claims no enum type at all', () => {
      const obligations = findDeclaredSurfaceObligations({
        boundedContextName: 'o-auth',
        contents: `import { OAuthClientGrantTypeEnum } from '@api/graphql';\n`,
        enumPropertyNames: [],
        excludedFiles: ['src/@api/o-auth/client/graphql/o-auth-client.graphql'],
        importingFile: 'backend/src/@app/o-auth/client/some.service.ts',
        moduleName: 'client',
        moduleNames: 'clients',
      });

      expect(obligations).to.deep.equal([]);
    });
  });
});
