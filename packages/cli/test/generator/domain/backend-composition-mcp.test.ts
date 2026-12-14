/**
 * `auroraMcpModules` of the generated `aurora-field-schemas.ts`: the entries of the package modules the
 * caller resolved as `hasMcp: true` come first, then the project entries.
 */

import { expect } from 'chai';

import { generateBackendComposition } from '../../../src/generator/domain/backend-composition.js';
import { parsePackageManifests } from '../../../src/generator/domain/package-manifest.js';

const FILE = 'src/@config/drizzle/aurora-field-schemas.ts';

function manifests() {
  return parsePackageManifests([
    {
      content: {
        backend: {
          aggregates: { reporting: ['report', { customFields: true, name: 'report-favorite' }] },
          paths: ['src/@api/reporting', 'src/@app/reporting'],
        },
        kind: 'framework',
        label: 'reporting',
        name: 'reporting',
        requires: ['identity'],
      },
      file: 'blueprint/packages/reporting.yaml',
    },
    {
      content: {
        backend: {
          aggregates: { iam: ['account', 'tenant'] },
          paths: ['src/@api/iam', 'src/@app/iam'],
        },
        kind: 'framework',
        label: 'identity',
        name: 'identity',
      },
      file: 'blueprint/packages/identity.yaml',
    },
  ]);
}

// A project entry that repeats a package one (same `id`) wins, so the id is listed once.
const FILTERED_ASSEMBLY = `export const auroraMcpModules = [
  ...packageMcpModules.filter((entry) => !projectMcpModules.some((own) => own.id === entry.id)),
  ...projectMcpModules,
];
`;

const mcpBlock = (files: Record<string, string>) => files[FILE].slice(files[FILE].indexOf('export const auroraMcpModules'));

describe('generateBackendComposition: MCP entries of package modules', () => {
  it('emits the entry of a flagged package module, with its barrel import, ahead of the project entries', () => {
    const files = generateBackendComposition(manifests(), new Set(['iam/account']));

    expect(files[FILE]).to.contain(
      "import { IamAccountFieldSchema, IamAccountMcpModule } from '@app/iam/account/domain/index.js';",
    );
    expect(files[FILE]).to.contain('const packageMcpModules = [IamAccountMcpModule];\n');
    expect(mcpBlock(files)).to.equal(FILTERED_ASSEMBLY);
  });

  it('emits only the flagged modules, in manifest order, and never the unflagged ones', () => {
    const files = generateBackendComposition(manifests(), new Set(['reporting/report', 'iam/account']));

    expect(files[FILE]).to.contain('const packageMcpModules = [IamAccountMcpModule, ReportingReportMcpModule];\n');
    expect(mcpBlock(files)).to.equal(FILTERED_ASSEMBLY);
    expect(files[FILE]).to.not.contain('IamTenantMcpModule');
    expect(files[FILE]).to.not.contain('ReportingReportFavoriteMcpModule');
  });

  it('keeps each id once when the project also registers a package module', () => {
    const files = generateBackendComposition(manifests(), new Set(['iam/account']));
    const assembly = files[FILE].slice(files[FILE].indexOf('const packageMcpModules')).replace('export ', '');

    // The emitted assembly is plain JavaScript: run it against stand-in entries.
    const evaluate = new Function(
      'IamAccountMcpModule',
      'projectMcpModules',
      `${assembly}\nreturn auroraMcpModules;`,
    ) as (packageEntry: object, projectEntries: object[]) => Array<{ id: string }>;
    const result = evaluate({ id: 'iam/account' }, [{ id: 'iam/account' }, { id: 'fixture/item' }]);

    expect(result.map((entry) => entry.id)).to.deep.equal(['iam/account', 'fixture/item']);
  });

  it('an empty set leaves the output as without the argument', () => {
    expect(generateBackendComposition(manifests(), new Set())).to.deep.equal(generateBackendComposition(manifests()));
    expect(mcpBlock(generateBackendComposition(manifests()))).to.equal(
      'export const auroraMcpModules = [...projectMcpModules];\n',
    );
  });

  it('ignores a flagged key that no installed manifest declares', () => {
    expect(generateBackendComposition(manifests(), new Set(['iam/ghost']))).to.deep.equal(
      generateBackendComposition(manifests()),
    );
  });
});
