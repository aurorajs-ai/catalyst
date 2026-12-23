/** `renderProject` against the CLI's own templates: the real catalog, every package at once. */

import { expect } from 'chai';
import * as fs from 'node:fs';
import { tmpdir } from 'node:os';
import { dirname, join, relative } from 'node:path';

import type { LockedPackage } from '../../../src/generator/domain/project-lockfile.ts';
import { parsePackageManifests } from '../../../src/generator/domain/package-manifest.ts';
import { loadTemplatePackageManifests } from '../../../src/generator/domain/package-manifest-loader.ts';
import { getBaseTemplatesDir } from '../../../src/generator/engine/template-engine.ts';
import { renderScaffold } from '../../../src/generator/handlers/monorepo.handler.ts';
import { renderProject } from '../../../src/generator/handlers/render-project.ts';
import { templatesWithFixturePipeline, writeTree } from './scaffold-fixtures.ts';

/** Every file under `root` keyed by relative path, with its content. */
function snapshot(root: string): Map<string, string> {
  const files = new Map<string, string>();
  const walk = (directory: string): void => {
    for (const entry of fs.readdirSync(directory, { withFileTypes: true })) {
      const path = join(directory, entry.name);

      if (entry.isDirectory()) walk(path);
      else files.set(relative(root, path), fs.readFileSync(path, 'utf8'));
    }
  };

  walk(root);

  return files;
}

/**
 * A templates directory that links every entry of the real one except `backend/<sidecar>/`, which is
 * a fixture holding `files`. The test then does not depend on what the committed mirror holds.
 */
function templatesWithFixtureSidecar(
  templates: string,
  tempDir: string,
  sidecar: string,
  files: Record<string, string>,
): string {
  const fixture = join(tempDir, 'templates');
  fs.mkdirSync(join(fixture, 'backend'), { recursive: true });

  for (const entry of fs.readdirSync(templates)) {
    if (entry !== 'backend') fs.symlinkSync(join(templates, entry), join(fixture, entry));
  }

  for (const entry of fs.readdirSync(join(templates, 'backend'))) {
    if (entry !== sidecar)
      fs.symlinkSync(
        join(templates, 'backend', entry),
        join(fixture, 'backend', entry),
      );
  }

  for (const [relativePath, content] of Object.entries(files)) {
    const target = join(fixture, 'backend', sidecar, relativePath);
    fs.mkdirSync(dirname(target), { recursive: true });
    fs.writeFileSync(target, content);
  }

  return fixture;
}

/** `tools` carries chapters plus both root files, `iam` only a `CONTEXT.md`. */
const templatesWithFixtureManual = (
  templates: string,
  tempDir: string,
): string =>
  templatesWithFixtureSidecar(templates, tempDir, 'manual', {
    'iam/CONTEXT.md': '# Iam\n',
    'tools/actions.yaml': '- id: create-key-value\n',
    'tools/CONTEXT.md': '# Tools\n',
    'tools/en/key-value.md': 'kv\n',
    'tools/es/key-value.md': 'clave-valor\n',
    'tools/processes.yaml': 'processes: []\n',
  });

/** The lockfile entries of a set the CLI ships: bare names. */
const lockedNames = (manifests: Array<{ name: string }>): LockedPackage[] =>
  manifests.map(({ name }) => ({ name }));

describe('renderProject', () => {
  let tempDir: string;
  const templates = getBaseTemplatesDir();
  const project = (...segments: string[]): string => join(tempDir, 'project', ...segments);

  beforeEach(() => {
    tempDir = fs.mkdtempSync(join(tmpdir(), 'aurora-render-project-'));
  });

  afterEach(() => {
    fs.rmSync(tempDir, { force: true, recursive: true });
  });

  it('renders the bare scaffold byte for byte when the package set is empty', () => {
    renderScaffold(templates, join(tempDir, 'scaffold'), '2.1.0', 'demo');
    renderProject(templates, join(tempDir, 'project'), '2.1.0', 'demo', [], []);

    expect(snapshot(join(tempDir, 'project'))).to.deep.equal(snapshot(join(tempDir, 'scaffold')));
  });

  it('names the board of the real scaffold after the project', () => {
    renderProject(templates, project(), '2.1.0', 'globex-production-planning', [], []);

    expect(fs.readFileSync(project('.backlog', 'config.yml'), 'utf8')).to.match(
      /^project_name: "globex-production-planning"$/m,
    );
  });

  it('renders the whole catalog twice into identical trees, lockfile listing every package', () => {
    const catalog = loadTemplatePackageManifests(templates);

    renderProject(templates, join(tempDir, 'first'), '2.1.0', 'demo', catalog, lockedNames(catalog));
    renderProject(templates, join(tempDir, 'second'), '2.1.0', 'demo', catalog, lockedNames(catalog));

    const first = snapshot(join(tempDir, 'first'));

    expect(first).to.deep.equal(snapshot(join(tempDir, 'second')));
    expect(first.get('aurora.lock.yaml')).to.contain('- identity').and.to.contain('- tools');
    expect(first.has('backend/package.yaml')).to.equal(false);
    expect(first.has('frontend/package.yaml')).to.equal(false);
  });

  describe('a package whose templates live in a second root', () => {
    const PORTAL_REPOSITORY = 'https://example.com/org/portal.repo';

    function portalRoot(): string {
      const root = join(tempDir, 'portal-tree');

      writeTree(root, {
        'backend/business-rules/portal/portal-rule.md': '# rule\n',
        'backend/manual/portal/CONTEXT.md': '# Portal\n',
        'backend/manual/portal/en/portal.md': 'portal chapter\n',
        'backend/packages/portal/package.yaml': `name: portal\nlabel: Portal\nkind: framework-solution\nrepository: ${PORTAL_REPOSITORY}\nbackend:\n  modules: [portal]\n  paths: [src/@app/portal]\nfrontend:\n  paths: [src/app/domains/admin/apps/portal]\n`,
        'backend/packages/portal/src/@app/portal/portal.ts': '// portal back\n',
        'frontend/navigation-i18n/portal/en.json': '{ "PortalNavigation": "Portal" }\n',
        'frontend/packages/portal/src/app/domains/admin/apps/portal/portal.ts': '// portal front\n',
      });

      return root;
    }

    function portalManifest() {
      return parsePackageManifests([
        {
          content: {
            backend: { modules: ['portal'], paths: ['src/@app/portal'] },
            frontend: { paths: ['src/app/domains/admin/apps/portal'] },
            kind: 'framework-solution',
            label: 'Portal',
            name: 'portal',
            repository: PORTAL_REPOSITORY,
          },
          file: 'blueprint/packages/portal.yaml',
        },
      ]);
    }

    it('reads declared paths, sidecars and navigation i18n from that root, never from the CLI one', () => {
      const root = portalRoot();

      renderProject(templates, project(), '3.2.0', 'demo', portalManifest(), [{ name: 'portal', source: PORTAL_REPOSITORY }], new Map([['portal', root]]));

      expect(fs.readFileSync(project('backend/src/@app/portal/portal.ts'), 'utf8')).to.equal('// portal back\n');
      expect(fs.readFileSync(project('frontend/src/app/domains/admin/apps/portal/portal.ts'), 'utf8')).to.equal('// portal front\n');
      expect(fs.readFileSync(project('blueprint/portal/business-rules/portal-rule.md'), 'utf8')).to.equal('# rule\n');
      expect(fs.readFileSync(project('blueprint/portal/CONTEXT.md'), 'utf8')).to.equal('# Portal\n');
      expect(fs.readFileSync(project('blueprint/portal/manual/en/portal.md'), 'utf8')).to.equal('portal chapter\n');
      expect(fs.readFileSync(project('frontend/public/i18n/navigation/en.json'), 'utf8')).to.contain('"PortalNavigation"');
    });

    it('writes the lockfile from the locked entries, keeping a source entry in its own form', () => {
      const tools = loadTemplatePackageManifests(templates).filter(({ name }) => name === 'tools');

      renderProject(

        templates,

        project(),

        '3.2.0',

        'demo',
        [...tools, ...portalManifest()],
        [{ name: 'tools' }, { name: 'portal', source: PORTAL_REPOSITORY }],
        new Map([['portal', portalRoot()]]),
      );

      expect(fs.readFileSync(project('aurora.lock.yaml'), 'utf8')).to.equal(
        `cliVersion: 3.2.0\npackages:\n  - name: portal\n    source: ${PORTAL_REPOSITORY}\n  - tools\n`,
      );
    });

    it('writes the manifest of every source entry to blueprint/packages/<name>.yaml, byte for byte, and none for a plain entry', () => {
      const tools = loadTemplatePackageManifests(templates).filter(({ name }) => name === 'tools');
      const root = portalRoot();

      renderProject(

        templates,

        project(),

        '3.2.0',

        'demo',
        [...tools, ...portalManifest()],
        [{ name: 'tools' }, { name: 'portal', source: PORTAL_REPOSITORY }],
        new Map([['portal', root]]),
      );

      expect(fs.readFileSync(project('blueprint/packages/portal.yaml'), 'utf8')).to.equal(
        fs.readFileSync(join(root, 'backend/packages/portal/package.yaml'), 'utf8'),
      );
      expect(fs.readdirSync(project('blueprint/packages'))).to.deep.equal(['portal.yaml']);
    });

    it('fails naming the package when a source entry has no fetched tree', () => {
      expect(() =>
        renderProject(templates, project(), '3.2.0', 'demo', [], [{ name: 'portal', source: PORTAL_REPOSITORY }]),
      ).to.throw(/portal/);
    });

    it('fails naming the package when the second root lacks a declared path', () => {
      fs.mkdirSync(join(tempDir, 'empty-root'), { recursive: true });

      expect(() =>
        renderProject(templates, project(), '3.2.0', 'demo', portalManifest(), [{ name: 'portal', source: PORTAL_REPOSITORY }], new Map([['portal', join(tempDir, 'empty-root')]])),
      ).to.throw(/portal.*src\/@app\/portal/);
    });

    it('generates the composition for the whole set, the CLI packages and the fetched one together', () => {
      const root = portalRoot();
      const tools = loadTemplatePackageManifests(templates).filter(({ name }) => name === 'tools');
      const manifests = [...tools, ...portalManifest()];

      renderProject(templates, project(), '3.2.0', 'demo', manifests, [{ name: 'tools' }, { name: 'portal', source: PORTAL_REPOSITORY }], new Map([['portal', root]]));

      const appModule = fs.readFileSync(project('backend/src/app.module.ts'), 'utf8');

      expect(appModule).to.contain('PortalModule');
      expect(fs.existsSync(project('backend/src/@app/tools'))).to.equal(true);
    });
  });

  describe('manual sidecar', () => {
    it('copies processes.yaml and CONTEXT.md into blueprint/<bc>/, not into manual/', () => {
      const catalog = loadTemplatePackageManifests(templates);

      renderProject(templatesWithFixtureManual(templates, tempDir), project(), '2.1.0', 'demo', catalog, lockedNames(catalog));

      expect(fs.readFileSync(project('blueprint', 'tools', 'processes.yaml'), 'utf8')).to.equal('processes: []\n');
      expect(fs.readFileSync(project('blueprint', 'tools', 'CONTEXT.md'), 'utf8')).to.equal('# Tools\n');
      expect(fs.existsSync(project('blueprint', 'tools', 'manual', 'processes.yaml'))).to.equal(false);
      expect(fs.existsSync(project('blueprint', 'tools', 'manual', 'CONTEXT.md'))).to.equal(false);
    });

    it('copies actions.yaml into blueprint/<bc>/, not into manual/', () => {
      const catalog = loadTemplatePackageManifests(templates);

      renderProject(templatesWithFixtureManual(templates, tempDir), project(), '2.1.0', 'demo', catalog, lockedNames(catalog));

      expect(fs.readFileSync(project('blueprint', 'tools', 'actions.yaml'), 'utf8')).to.equal('- id: create-key-value\n');
      expect(fs.existsSync(project('blueprint', 'tools', 'manual', 'actions.yaml'))).to.equal(false);
    });

    it('copies the chapters into blueprint/<bc>/manual/, language folders included, beside the catalog', () => {
      const catalog = loadTemplatePackageManifests(templates);

      renderProject(templatesWithFixtureManual(templates, tempDir), project(), '2.1.0', 'demo', catalog, lockedNames(catalog));

      expect(fs.readFileSync(project('blueprint', 'tools', 'manual', 'en', 'key-value.md'), 'utf8')).to.equal('kv\n');
      expect(fs.readFileSync(project('blueprint', 'tools', 'manual', 'es', 'key-value.md'), 'utf8')).to.equal(
        'clave-valor\n',
      );
      expect(fs.existsSync(project('blueprint', 'tools', 'processes.yaml'))).to.equal(true);
    });

    it('installs a bounded context that ships only CONTEXT.md, with no manual/ folder', () => {
      const catalog = loadTemplatePackageManifests(templates);

      renderProject(templatesWithFixtureManual(templates, tempDir), project(), '2.1.0', 'demo', catalog, lockedNames(catalog));

      expect(fs.readFileSync(project('blueprint', 'iam', 'CONTEXT.md'), 'utf8')).to.equal('# Iam\n');
      expect(fs.existsSync(project('blueprint', 'iam', 'manual'))).to.equal(false);
      expect(fs.existsSync(project('blueprint', 'iam', 'processes.yaml'))).to.equal(false);
    });

    it('copies the sidecars of the rendered packages only, not of the rest of the catalog', () => {
      const catalog = loadTemplatePackageManifests(templates).filter(({ name }) => name === 'tools');

      renderProject(templatesWithFixtureManual(templates, tempDir), project(), '2.1.0', 'demo', catalog, lockedNames(catalog));

      expect(fs.existsSync(project('blueprint', 'tools', 'CONTEXT.md'))).to.equal(true);
      expect(fs.existsSync(project('blueprint', 'iam'))).to.equal(false);
    });
  });

  describe('agents sidecar', () => {
    it('copies each .agent file byte-identical into blueprint/<bc>/agents/ of the rendered packages', () => {
      const files = {
        'tools/triage.agent': '---\nmajor: 1\n---\n# ñ\n',
        'iam/other.agent': 'major: 1\n',
      };
      const catalog = loadTemplatePackageManifests(templates).filter(({ name }) => name === 'tools');

      renderProject(
        templatesWithFixtureSidecar(templates, tempDir, 'agents', files),
        project(),
        '2.1.0',
        'demo',
        catalog,
        lockedNames(catalog),
      );

      expect(fs.readFileSync(project('blueprint', 'tools', 'agents', 'triage.agent'), 'utf8')).to.equal(
        files['tools/triage.agent'],
      );
      expect(fs.existsSync(project('blueprint', 'iam'))).to.equal(false);
    });
  });

  describe('module definitions sidecar', () => {
    const definitions = {
      'iam/account.module.yaml': 'boundedContext: iam\nmodule: account\n# ñ\n',
      'iam/role.module.yaml': 'boundedContext: iam\nmodule: role\n',
      'tools/key-value.module.yaml':
        'boundedContext: tools\nmodule: key-value\n',
    };
    const withDefinitions = (): string =>
      templatesWithFixtureSidecar(
        templates,
        tempDir,
        'module-definitions',
        definitions,
      );

    it('copies each *.module.yaml byte-identical into blueprint/<bc>/, not into a module-definitions/ folder', () => {
      const catalog = loadTemplatePackageManifests(templates);

      renderProject(
        withDefinitions(),
        project(),
        '2.1.0',
        'demo',
        catalog,
        lockedNames(catalog),
      );

      for (const [file, content] of Object.entries(definitions)) {
        expect(fs.readFileSync(project('blueprint', file), 'utf8')).to.equal(
          content,
        );
      }
      expect(
        fs.existsSync(project('blueprint', 'iam', 'module-definitions')),
      ).to.equal(false);
      expect(
        fs.existsSync(project('blueprint', 'tools', 'module-definitions')),
      ).to.equal(false);
    });

    it('copies the definitions of the rendered packages only, not of the rest of the catalog', () => {
      const catalog = loadTemplatePackageManifests(templates).filter(
        ({ name }) => name === 'tools',
      );

      renderProject(
        withDefinitions(),
        project(),
        '2.1.0',
        'demo',
        catalog,
        lockedNames(catalog),
      );

      expect(
        fs.existsSync(project('blueprint', 'tools', 'key-value.module.yaml')),
      ).to.equal(true);
      expect(fs.existsSync(project('blueprint', 'iam'))).to.equal(false);
    });

    describe('hasMcp of a package module, read from the copied module YAML', () => {
      const fieldSchemas = (): string =>
        fs.readFileSync(project('backend/src/@config/drizzle/aurora-field-schemas.ts'), 'utf8');
      const tools = (): ReturnType<typeof loadTemplatePackageManifests> =>
        loadTemplatePackageManifests(templates).filter(({ name }) => name === 'tools');
      const render = (files: Record<string, string>): void =>
        renderProject(
          templatesWithFixtureSidecar(templates, tempDir, 'module-definitions', files),
          project(),
          '2.1.0',
          'demo',
          tools(),
          lockedNames(tools()),
        );

      it('registers the MCP entry of a flagged package module and of no other', () => {
        render({
          'tools/assistant-usage.module.yaml': 'boundedContextName: tools\nmoduleName: assistant-usage\nhasMcp: true\n',
          'tools/assistant-conversation.module.yaml': 'boundedContextName: tools\nmoduleName: assistant-conversation\nhasMcp: false\n',
        });

        expect(fieldSchemas()).to.match(
          /import \{[^}]*ToolsAssistantUsageMcpModule[^}]*\} from '@app\/tools\/assistant-usage\/domain\/index\.js';/,
        );
        expect(fieldSchemas()).to.contain('const packageMcpModules = [ToolsAssistantUsageMcpModule];');
        expect(fieldSchemas()).to.contain('...packageMcpModules.filter(');
        expect(fieldSchemas()).to.not.contain('ToolsAssistantConversationMcpModule');
      });

      it('registers nothing when no package module declares the flag', () => {
        render({ 'tools/assistant-usage.module.yaml': 'boundedContextName: tools\nmoduleName: assistant-usage\n' });

        expect(fieldSchemas()).to.contain('export const auroraMcpModules = [...projectMcpModules];');
      });

      it('fails naming the module when the flag is not a literal boolean', () => {
        expect(() =>
          render({ 'tools/assistant-usage.module.yaml': 'boundedContextName: tools\nmoduleName: assistant-usage\nhasMcp: "yes"\n' }),
        ).to.throw(/hasMcp[\s\S]*tools\/assistant-usage|tools\/assistant-usage[\s\S]*hasMcp/);
      });
    });

    it('reads a framework solution from its own clone, never from the CLI templates', () => {
      const repository = 'https://example.com/org/portal.repo';
      const root = join(tempDir, 'portal-tree');

      writeTree(root, {
        'backend/module-definitions/portal/order.module.yaml':
          'module: order\n',
        'backend/packages/portal/package.yaml': `name: portal\nlabel: Portal\nkind: framework-solution\nrepository: ${repository}\nbackend:\n  modules: [portal]\n  paths: [src/@app/portal]\nfrontend:\n  paths: [src/app/domains/admin/apps/portal]\n`,
        'backend/packages/portal/src/@app/portal/portal.ts': '// portal back\n',
        'frontend/packages/portal/src/app/domains/admin/apps/portal/portal.ts':
          '// portal front\n',
      });
      const manifests = parsePackageManifests([
        {
          content: {
            backend: { modules: ['portal'], paths: ['src/@app/portal'] },
            frontend: { paths: ['src/app/domains/admin/apps/portal'] },
            kind: 'framework-solution',
            label: 'Portal',
            name: 'portal',
            repository,
          },
          file: 'blueprint/packages/portal.yaml',
        },
      ]);
      const cliTemplates = templatesWithFixtureSidecar(
        templates,
        tempDir,
        'module-definitions',
        {
          'portal/from-cli.module.yaml': 'module: from-cli\n',
        },
      );

      renderProject(
        cliTemplates,
        project(),
        '3.2.0',
        'demo',
        manifests,
        [{ name: 'portal', source: repository }],
        new Map([['portal', root]]),
      );

      expect(
        fs.readFileSync(project('blueprint/portal/order.module.yaml'), 'utf8'),
      ).to.equal('module: order\n');
      expect(
        fs.existsSync(project('blueprint/portal/from-cli.module.yaml')),
      ).to.equal(false);
    });
  });

  describe('declared pipeline set', () => {
    const SET = {
      'github/coolify/.github/workflows/deploy.yml': 'workflow\n',
      'github/coolify/backend/Dockerfile': 'backend image\n',
      'README.md': 'not part of any set\n',
    };
    const fixture = (): string => templatesWithFixturePipeline(templates, join(tempDir, 'templates'), SET);

    it('copies the declared set at project paths, dot-directory intact, and keeps the field in the lockfile', () => {
      renderProject(fixture(), project(), '2.1.0', 'demo', [], [], new Map(), { pipeline: 'github/coolify' });

      expect(fs.readFileSync(project('.github', 'workflows', 'deploy.yml'), 'utf8')).to.equal('workflow\n');
      expect(fs.readFileSync(project('backend', 'Dockerfile'), 'utf8')).to.equal('backend image\n');
      expect(fs.existsSync(project('README.md'))).to.equal(false);
      expect(fs.readFileSync(project('aurora.lock.yaml'), 'utf8')).to.contain('pipeline: github/coolify');
    });

    it('renders no pipeline file when the lockfile declares no set', () => {
      renderProject(fixture(), project(), '2.1.0', 'demo', [], []);

      expect(fs.existsSync(project('.github', 'workflows', 'deploy.yml'))).to.equal(false);
      expect(fs.existsSync(project('backend', 'Dockerfile'))).to.equal(false);
      expect(fs.readFileSync(project('aurora.lock.yaml'), 'utf8')).to.not.contain('pipeline');
    });

    it('throws naming a declared set the CLI does not ship', () => {
      expect(() =>
        renderProject(fixture(), project(), '2.1.0', 'demo', [], [], new Map(), { pipeline: 'gitlab/coolify' }),
      ).to.throw(/gitlab\/coolify/);
    });
  });
});
