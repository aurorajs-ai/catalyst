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
      excludedFiles: ['src/@api/o-auth/credential/graphql/o-auth-credential.graphql'],
      importingFile: 'backend/src/@app/o-auth/credential/application/create/o-auth-create-credential.service.ts',
      moduleName: 'credential',
      moduleNames: 'credentials',
    });

    expect(obligations).to.deep.equal([]);
  });
});
