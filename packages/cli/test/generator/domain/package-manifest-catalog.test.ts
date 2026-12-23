/**
 * The hand-written manifests of the source monorepo (`blueprint/packages/`) against the `catalyst add`
 * catalog: a missing or extra manifest fails here, and so does one that breaks the manifest contract.
 */

import { expect } from 'chai';
import { readFileSync } from 'node:fs';
import { fileURLToPath } from 'node:url';

import { generateBackendComposition } from '../../../src/generator/domain/backend-composition.ts';
import { PACKAGES } from '../../../src/generator/domain/config.ts';
import { generateFrontendComposition } from '../../../src/generator/domain/frontend-composition.ts';
import { loadPackageManifests } from '../../../src/generator/domain/package-manifest-loader.ts';

const MANIFESTS_DIRECTORY = fileURLToPath(
  new URL('../../../../../blueprint/packages', import.meta.url),
);

function scaffoldDependencies(half: 'backend' | 'frontend'): Set<string> {
  const file = fileURLToPath(
    new URL(
      `../../../src/templates/${half}/application/package.json`,
      import.meta.url,
    ),
  );
  const { dependencies, devDependencies } = JSON.parse(
    readFileSync(file, 'utf8'),
  ) as {
    dependencies?: Record<string, string>;
    devDependencies?: Record<string, string>;
  };

  return new Set([
    ...Object.keys(dependencies ?? {}),
    ...Object.keys(devDependencies ?? {}),
  ]);
}

describe('blueprint/packages manifests', () => {
  it('validate as one set', () => {
    expect(() => loadPackageManifests(MANIFESTS_DIRECTORY)).to.not.throw();
  });

  it('name exactly the packages of the PACKAGES catalog, framework packages only', () => {
    const names = loadPackageManifests(MANIFESTS_DIRECTORY)
      .filter((manifest) => manifest.kind === 'framework')
      .map((manifest) => manifest.name);

    expect(names).to.have.members(PACKAGES.map((entry) => entry.packageFolder));
    expect(names).to.have.lengthOf(PACKAGES.length);
  });

  it('classify the catalog: the portal is the one framework solution among the known names', () => {
    const kinds = new Map(
      loadPackageManifests(MANIFESTS_DIRECTORY).map((manifest) => [manifest.name, manifest.kind]),
    );

    for (const name of [
      'automation', 'common', 'dashboard', 'fiscal', 'hub', 'identity', 'mcp',
      'queue-manager', 'reporting', 'sap-integration', 'storage-account', 'tools',
    ]) {
      expect(kinds.get(name), name).to.equal('framework');
    }

    expect(kinds.get('business-partner-portal')).to.equal('framework-solution');
  });

  it('install the halves the catalog declares', () => {
    const manifests = loadPackageManifests(MANIFESTS_DIRECTORY);

    for (const entry of PACKAGES) {
      const manifest = manifests.find(
        (candidate) => candidate.name === entry.packageFolder,
      );

      if (!manifest) throw new Error(`no manifest for ${entry.packageFolder}`);

      expect(
        manifest.backend.paths.length > 0,
        `${entry.packageFolder} back`,
      ).to.equal(entry.halves.includes('back'));
      expect(
        manifest.frontend.paths.length > 0,
        `${entry.packageFolder} front`,
      ).to.equal(entry.halves.includes('front'));
    }
  });

  it('make identity a package of its own that requires tools', () => {
    const identity = loadPackageManifests(MANIFESTS_DIRECTORY).find(
      (manifest) => manifest.name === 'identity',
    );

    expect(identity?.requires).to.deep.equal(['tools']);
    expect(identity?.backend.paths)
      .to.include('src/@app/iam')
      .and.to.include('src/@app/o-auth');
    expect(identity?.backend.paths).to.not.include('src/@app/tools');
  });

  it('gives identity the client code, and no default for the client secret and the allowed origins', () => {
    const identity = loadPackageManifests(MANIFESTS_DIRECTORY).find(
      (manifest) => manifest.name === 'identity',
    );

    expect(identity?.env).to.have.property('OAUTH_APPLICATION_CODE', 'aurora');
    expect(identity?.env).to.have.property('OAUTH_APPLICATION_SECRET', null);
    expect(identity?.env).to.have.property('APP_CORS_ORIGIN', null);
  });

  describe('the tools assistant', () => {
    const manifests = loadPackageManifests(MANIFESTS_DIRECTORY);
    const tools = manifests.find((manifest) => manifest.name === 'tools');

    it('requires ANTHROPIC_API_KEY and ships its model composition point', () => {
      expect(tools?.env).to.have.property('ANTHROPIC_API_KEY', null);
      expect(tools?.backend.paths).to.include('src/@config/tools-assistant');
    });

    it('registers its three aggregates and the role relation in the backend composition', () => {
      const files = generateBackendComposition(manifests);
      const fieldSchemas = files['src/@config/drizzle/aurora-field-schemas.ts'];
      const drizzle = files['src/@config/drizzle/aurora-drizzle-schema.ts'];

      for (const name of ['Conversation', 'Usage', 'UsagePolicy']) {
        expect(fieldSchemas).to.contain(`ToolsAssistant${name}FieldSchema`);
      }

      expect(drizzle).to.contain('toolsAssistantUsagePolicy');
      expect(drizzle).to.contain('r.toolsAssistantUsagePolicy.roleId');
    });

    it('binds HelpAssistantEntry to the tools adapter in the frontend port providers', () => {
      const providers =
        generateFrontendComposition(manifests)['src/app/aurora-port.providers.ts'];

      expect(providers).to.contain(
        '{ provide: HelpAssistantEntry, useClass: ToolsHelpAssistantEntry }',
      );
      // The providers are eager: importing the assistant barrel would pull the chat into the
      // initial bundle, so the adapter comes from its own file.
      expect(providers).to.contain(
        "import { ToolsHelpAssistantEntry } from './domains/admin/apps/tools/assistant/tools-help-assistant-entry';",
      );
    });

    it('binds CommandPaletteAssistant to the tools adapter in the frontend port providers', () => {
      const providers =
        generateFrontendComposition(manifests)['src/app/aurora-port.providers.ts'];

      expect(providers).to.contain(
        '{ provide: CommandPaletteAssistant, useClass: ToolsCommandPaletteAssistant }',
      );
      // Same reason as HelpAssistantEntry: a barrel import would pull the assistant into the
      // initial bundle.
      // The token comes from its own file (a declared tsconfig alias), not the module barrel: the
      // barrel also exports the palette components, which esbuild cannot tree-shake out of the
      // eager providers.
      expect(providers).to.contain(
        "import { CommandPaletteAssistant } from '@aurora/modules/command-palette/command-palette-assistant';",
      );
      expect(providers).to.contain(
        "import { ToolsCommandPaletteAssistant } from './domains/admin/apps/tools/assistant/tools-command-palette-assistant';",
      );
    });
  });

  it('make hub a package that requires identity and ships its own bounded context only', () => {
    const hub = loadPackageManifests(MANIFESTS_DIRECTORY).find(
      (manifest) => manifest.name === 'hub',
    );

    expect(hub?.requires).to.deep.equal(['identity']);
    expect(hub?.backend.paths)
      .to.include('src/@app/hub')
      .and.to.include('src/@api/hub');
    expect(hub?.backend.paths).to.not.include('src/@app/iam');
    expect(hub?.frontend.paths).to.include('src/app/domains/admin/apps/hub');
  });

  it('declare only npm dependencies the scaffold does not already ship', () => {
    const shipped = {
      backend: scaffoldDependencies('backend'),
      frontend: scaffoldDependencies('frontend'),
    };
    const duplicated: string[] = [];

    for (const manifest of loadPackageManifests(MANIFESTS_DIRECTORY)) {
      for (const half of ['backend', 'frontend'] as const) {
        const declared = Object.keys(manifest[half].dependencies);

        for (const name of declared) {
          if (shipped[half].has(name))
            duplicated.push(`${manifest.name} ${half} ${name}`);
        }
      }
    }

    expect(duplicated).to.deep.equal([]);
  });
});
