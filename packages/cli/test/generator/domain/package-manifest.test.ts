import { expect } from 'chai';

import {
  PackageManifestError,
  type PackageManifestSource,
  parsePackageManifests,
} from '../../../src/generator/domain/package-manifest.js';

function source(
  name: string,
  content: Record<string, unknown> = {},
): PackageManifestSource {
  return {
    content: { kind: 'framework', label: name, name, ...content },
    file: `blueprint/packages/${name}.yaml`,
  };
}

const EMPTY_FRONTEND_COMPOSITION = {
  bindings: [],
  navigation: { navMain: [], projects: [] },
  routes: [],
  widgets: [],
};

const EMPTY_COMPOSITION = {
  aggregates: {},
  bridges: { imports: [], providers: [] },
  modules: [],
  queues: [],
  relations: {},
};

function errorOf(sources: PackageManifestSource[]): string {
  try {
    parsePackageManifests(sources);
  } catch (error) {
    expect(error).to.be.instanceOf(PackageManifestError);
    return (error as Error).message;
  }

  throw new Error('expected parsePackageManifests to throw');
}

const reportingBackend = {
  aggregates: {
    reporting: [
      'report',
      'report-category',
      { customFields: true, name: 'report-favorite' },
    ],
  },
  modules: ['reporting'],
  paths: ['src/@api/reporting', 'src/@app/reporting'],
  relations: {
    reportingReport: {
      favorites: {
        from: 'id',
        many: 'iamAccount',
        through: { from: 'reportId', table: 'reportingReportFavorite', to: 'accountId' },
        to: 'id',
      },
    },
    reportingReportFavorite: {
      account: { from: 'accountId', one: 'iamAccount', to: 'id' },
    },
  },
};


const production = (imports: string[]): PackageManifestSource[] => [
  source('tools', { backend: { paths: ['src/@api/tools', 'src/@app/tools'] } }),
  source('common', { backend: { paths: ['src/@api/common', 'src/@app/common'] } }),
  source('identity', {
    backend: { paths: ['src/@api/iam', 'src/@app/iam', 'src/@api/o-auth'] },
    requires: ['tools'],
  }),
  source('production-planning', {
    backend: {
      bridges: { imports },
      paths: ['src/@api/production-planning', 'src/@app/production-planning'],
    },
    requires: ['identity'],
  }),
];


const provider = (extra: Record<string, unknown> = {}): Record<string, unknown> => ({
  name: 'account-loader',
  token: { from: '@aurora/modules/index.js', name: 'ACCOUNT_LOADER' },
  ...extra,
});
const withProvider = (
  entry: unknown,
  paths: string[] = ['src/@bridges/providers/account-loader.bridge.ts'],
): PackageManifestSource[] => [
  source('identity', { backend: { bridges: { providers: [entry] }, paths } }),
];


function relationError(relation: unknown): string {
  return errorOf([
    source('reporting', {
      backend: {
        ...reportingBackend,
        relations: { reportingReportFavorite: { account: relation } },
      },
    }),
  ]);
}


function binding(token: Record<string, string>, adapter?: Record<string, string>): unknown {
  return {
  adapter: adapter ?? {
    from: './domains/admin/apps/reporting/adapters',
    name: 'ReportingAdapter',
  },
  token,
  };
}

describe('manifest kind', () => {
  const raw = (name: string, content: Record<string, unknown>): PackageManifestSource => ({
    content: { label: name, name, ...content },
    file: `blueprint/packages/${name}.yaml`,
  });

  it('rejects a manifest without kind, naming the manifest and the field', () => {
    const message = errorOf([raw('x', {})]);

    expect(message).to.include('blueprint/packages/x.yaml kind');
  });

  it('rejects an unknown kind', () => {
    const message = errorOf([raw('x', { kind: 'client-solution' })]);

    expect(message).to.include('blueprint/packages/x.yaml kind').and.to.include('client-solution');
  });

  it('rejects a framework-solution without repository', () => {
    const message = errorOf([raw('x', { kind: 'framework-solution' })]);

    expect(message).to.include('blueprint/packages/x.yaml repository');
  });

  it('rejects a framework package that declares a repository', () => {
    const message = errorOf([
      raw('x', { kind: 'framework', repository: 'git@github.com:org/x.git' }),
    ]);

    expect(message).to.include('blueprint/packages/x.yaml repository');
  });

  it('accepts a framework-solution with a repository and keeps both fields', () => {
    const [manifest] = parsePackageManifests([
      raw('x', { kind: 'framework-solution', repository: 'git@github.com:org/x.git' }),
    ]);

    expect(manifest.kind).to.equal('framework-solution');
    expect(manifest.repository).to.equal('git@github.com:org/x.git');
  });

  it('leaves repository undefined on a framework package', () => {
    const [manifest] = parsePackageManifests([source('x')]);

    expect(manifest.kind).to.equal('framework');
    expect(manifest.repository).to.equal(undefined);
  });

  it('rejects a framework package that requires a framework solution, naming both', () => {
    const message = errorOf([
      raw('portal', { kind: 'framework-solution', repository: 'git@github.com:org/p.git' }),
      raw('core', { kind: 'framework', requires: ['portal'] }),
    ]);

    expect(message)
      .to.include('blueprint/packages/core.yaml')
      .and.to.include('portal')
      .and.to.include('framework-solution');
  });

  it('lets a framework solution require a framework package', () => {
    expect(() =>
      parsePackageManifests([
        raw('core', { kind: 'framework' }),
        raw('portal', {
          kind: 'framework-solution',
          repository: 'git@github.com:org/p.git',
          requires: ['core'],
        }),
      ]),
    ).to.not.throw();
  });
});

describe('parsePackageManifests', () => {
  it('accepts a manifest declaring every contract field', () => {
    const manifests = parsePackageManifests([
      source('tools', { backend: { paths: ['src/@app/tools'] } }),
      source('queue-manager', {
        backend: {
          dependencies: { '@nestjs/bullmq': '11.0.4', bullmq: '5.58.0-beta.1' },
          paths: ['src/@app/queue-manager', 'src/@config/bullmq'],
        },
        env: { QUEUE_PREFIX: 'aurora' },
        frontend: {
          paths: ['src/app/domains/admin/bounded-contexts/queue-manager'],
        },
        requires: ['tools'],
      }),
    ]);

    expect(manifests.map((m) => m.name)).to.deep.equal([
      'tools',
      'queue-manager',
    ]);
    expect(manifests[1]).to.deep.equal({
      backend: {
        ...EMPTY_COMPOSITION,
        dependencies: { '@nestjs/bullmq': '11.0.4', bullmq: '5.58.0-beta.1' },
        paths: ['src/@app/queue-manager', 'src/@config/bullmq'],
      },
      env: { QUEUE_PREFIX: 'aurora' },
      frontend: {
        ...EMPTY_FRONTEND_COMPOSITION,
        dependencies: {},
        paths: ['src/app/domains/admin/bounded-contexts/queue-manager'],
      },
      kind: 'framework',
      label: 'queue-manager',
      name: 'queue-manager',
      requires: ['tools'],
    });
  });

  it('defaults an undeclared half to no paths and no dependencies', () => {
    const [manifest] = parsePackageManifests([source('storage-account')]);

    expect(manifest.backend).to.deep.equal({
      ...EMPTY_COMPOSITION,
      dependencies: {},
      paths: [],
    });
    expect(manifest.frontend).to.deep.equal({
      ...EMPTY_FRONTEND_COMPOSITION,
      dependencies: {},
      paths: [],
    });
    expect(manifest.requires).to.deep.equal([]);
    expect(manifest.env).to.deep.equal({});
  });

  it('rejects an npm dependency without an exact version, naming the manifest and the dependency', () => {
    const message = errorOf([
      source('queue-manager', {
        backend: { dependencies: { bullmq: '^6.5.1' } },
      }),
    ]);

    expect(message).to.include('blueprint/packages/queue-manager.yaml');
    expect(message).to.include('backend.dependencies.bullmq');
    expect(message).to.include('^6.5.1');
  });

  it('rejects an unpinned frontend dependency (latest, range, missing patch)', () => {
    for (const version of ['latest', '~1.2.3', '1.2', '>=1.0.0', '']) {
      const message = errorOf([
        source('dashboard', {
          frontend: { dependencies: { echarts: version } },
        }),
      ]);

      expect(message, version).to.include('frontend.dependencies.echarts');
    }
  });

  it('rejects an unknown top-level field, naming the manifest and the field', () => {
    const message = errorOf([
      source('identity', { postInstall: 'pnpm build' }),
    ]);

    expect(message).to.include('blueprint/packages/identity.yaml');
    expect(message).to.include('postInstall');
  });

  it('rejects an unknown field inside a half', () => {
    const message = errorOf([
      source('identity', { backend: { hooks: ['x'], paths: [] } }),
    ]);

    expect(message).to.include('blueprint/packages/identity.yaml');
    expect(message).to.include('backend.hooks');
  });

  it('rejects devDependencies: a manifest declares only dependencies the scaffold does not ship', () => {
    const message = errorOf([
      source('x', { backend: { devDependencies: { '@types/x': '4.0.1' } } }),
    ]);

    expect(message)
      .to.include('blueprint/packages/x.yaml')
      .and.to.include('backend.devDependencies');
  });

  it('rejects a requires entry naming no package, naming the manifest and the package', () => {
    const message = errorOf([
      source('identity'),
      source('reporting', { requires: ['identty'] }),
    ]);

    expect(message).to.include('blueprint/packages/reporting.yaml');
    expect(message).to.include('requires');
    expect(message).to.include('identty');
  });

  it('rejects a requires version range', () => {
    const message = errorOf([
      source('identity'),
      source('reporting', { requires: ['identity@^2'] }),
    ]);

    expect(message).to.include('blueprint/packages/reporting.yaml');
    expect(message).to.include('identity@^2');
  });

  it('rejects a requires cycle, naming every package of the cycle', () => {
    const message = errorOf([
      source('a', { requires: ['b'] }),
      source('b', { requires: ['c'] }),
      source('c', { requires: ['a'] }),
      source('d', { requires: ['a'] }),
    ]);

    expect(message).to.include('requires cycle');
    expect(message).to.match(/a -> b -> c -> a/);
  });

  it('rejects a package that requires itself', () => {
    const message = errorOf([source('a', { requires: ['a'] })]);

    expect(message).to.match(/requires cycle.*a -> a/);
  });

  it('rejects a missing or empty name and label', () => {
    const noName = errorOf([
      { content: { label: 'X' }, file: 'blueprint/packages/x.yaml' },
    ]);
    const noLabel = errorOf([
      { content: { name: 'x' }, file: 'blueprint/packages/x.yaml' },
    ]);

    expect(noName).to.include('blueprint/packages/x.yaml').and.to.include('name');
    expect(noLabel)
      .to.include('blueprint/packages/x.yaml')
      .and.to.include('label');
  });

  it('rejects a name that differs from the file it lives in', () => {
    const message = errorOf([
      { content: { label: 'X', name: 'y' }, file: 'blueprint/packages/x.yaml' },
    ]);

    expect(message).to.include('blueprint/packages/x.yaml').and.to.include('"y"');
  });

  it('rejects non-string copy paths and non-string env values', () => {
    const paths = errorOf([source('x', { backend: { paths: ['src/ok', 3] } })]);
    const env = errorOf([source('x', { env: { PORT: 3000 } })]);

    expect(paths).to.include('backend.paths');
    expect(env).to.include('env.PORT');
  });

  it('accepts null as the value of a required env key with no valid default', () => {
    const [manifest] = parsePackageManifests([
      source('x', { env: { MAILER_HOST: null, PORT: '3000' } }),
    ]);

    expect(manifest.env).to.deep.equal({ MAILER_HOST: null, PORT: '3000' });
  });

  it('rejects a manifest that is not a mapping', () => {
    const message = errorOf([
      { content: ['a'], file: 'blueprint/packages/x.yaml' },
    ]);

    expect(message).to.include('blueprint/packages/x.yaml');
  });

  it('reports every error of every manifest in one message', () => {
    const message = errorOf([
      source('a', { postInstall: 'x' }),
      source('b', { backend: { dependencies: { bullmq: '^1.0.0' } } }),
    ]);

    expect(message)
      .to.include('blueprint/packages/a.yaml')
      .and.to.include('blueprint/packages/b.yaml');
  });

describe('backend composition fields', () => {
  it('types every composition field and normalizes plain aggregate names', () => {
    const [manifest] = parsePackageManifests([
      source('reporting', {
        backend: {
          ...reportingBackend,
          bridges: {
            imports: ['reporting'],
            providers: [
              {
                adapter: {
                  from: '@bridges/reporting/x/adapters/index.js',
                  name: 'XAdapter',
                },
                name: 'reporting-x',
                token: { from: '@bridges/reporting/x/index.js', name: 'REPORTING_X' },
              },
            ],
          },
          paths: [
            ...reportingBackend.paths,
            'src/@bridges/providers/reporting-x.bridge.ts',
            'src/@config/bullmq/reporting-queue.constants.ts',
          ],
          queues: ['reporting-queue.constants'],
        },
      }),
    ]);

    expect(manifest.backend.modules).to.deep.equal(['reporting']);
    expect(manifest.backend.aggregates).to.deep.equal({
      reporting: [
        { customFields: false, name: 'report' },
        { customFields: false, name: 'report-category' },
        { customFields: true, name: 'report-favorite' },
      ],
    });
    expect(manifest.backend.relations).to.deep.equal(reportingBackend.relations);
    expect(manifest.backend.bridges.providers[0].name).to.equal('reporting-x');
    expect(manifest.backend.queues).to.deep.equal(['reporting-queue.constants']);
  });

  it('rejects a module of a bounded context the package does not own', () => {
    const message = errorOf([
      source('reporting', { backend: { ...reportingBackend, modules: ['iam'] } }),
    ]);

    expect(message)
      .to.include('blueprint/packages/reporting.yaml')
      .and.to.include('backend.modules')
      .and.to.include('iam');
  });

  it('rejects aggregates of a bounded context the package does not own', () => {
    const message = errorOf([
      source('reporting', {
        backend: { ...reportingBackend, aggregates: { iam: ['account'] } },
      }),
    ]);

    expect(message)
      .to.include('backend.aggregates')
      .and.to.include('iam');
  });

  it('counts a bounded context owned through a path below its @api or @app root', () => {
    const manifests = parsePackageManifests([
      source('reporting', {
        backend: {
          modules: ['reporting'],
          paths: ['src/@api/reporting/report'],
        },
      }),
    ]);

    expect(manifests[0].backend.modules).to.deep.equal(['reporting']);
  });

  it('rejects an aggregate entry with an unknown field or customFields other than true', () => {
    const unknownField = errorOf([
      source('reporting', {
        backend: {
          ...reportingBackend,
          aggregates: { reporting: [{ hooks: 'x', name: 'report' }] },
        },
      }),
    ]);
    const falseFlag = errorOf([
      source('reporting', {
        backend: {
          ...reportingBackend,
          aggregates: { reporting: [{ customFields: false, name: 'report' }] },
        },
      }),
    ]);

    expect(unknownField).to.include('backend.aggregates.reporting').and.to.include('hooks');
    expect(falseFlag).to.include('backend.aggregates.reporting').and.to.include('customFields');
  });

  it('rejects a relations key that is not the schema key of a declared aggregate', () => {
    const message = errorOf([
      source('reporting', {
        backend: {
          ...reportingBackend,
          relations: { reportingTypo: { account: { from: 'a', one: 'iamAccount', to: 'id' } } },
        },
      }),
    ]);

    expect(message)
      .to.include('blueprint/packages/reporting.yaml')
      .and.to.include('backend.relations')
      .and.to.include('reportingTypo');
  });

  it('rejects a relation written as code', () => {
    const message = errorOf([
      source('reporting', {
        backend: {
          ...reportingBackend,
          relations: {
            reportingReportFavorite: {
              account:
                'r.one.iamAccount({ from: r.reportingReportFavorite.accountId, to: r.iamAccount.id })',
            },
          },
        },
      }),
    ]);

    expect(message)
      .to.include('blueprint/packages/reporting.yaml')
      .and.to.include('backend.relations.reportingReportFavorite.account');
  });

  it('accepts a many relation without a through table', () => {
    const [manifest] = parsePackageManifests([
      source('reporting', {
        backend: {
          ...reportingBackend,
          relations: {
            reportingReport: {
              histories: { from: 'id', many: 'reportingReportFavorite', to: 'reportId' },
            },
          },
        },
      }),
    ]);

    expect(manifest.backend.relations.reportingReport.histories).to.deep.equal({
      from: 'id',
      many: 'reportingReportFavorite',
      to: 'reportId',
    });
  });

  it('rejects a malformed through, an unknown field, and both one and many', () => {
    expect(relationError({ expression: 'x', from: 'a', one: 'iamAccount', to: 'id' })).to.include(
      'expression',
    );
    expect(
      relationError({ from: 'a', many: 'iamAccount', through: 'pivot', to: 'id' }),
    ).to.include('through');
    expect(
      relationError({ from: 'a', many: 'iamAccount', through: { table: 't' }, to: 'id' }),
    ).to.include('through');
    expect(relationError({ from: 'a', many: 'iamAccount', one: 'iamAccount', to: 'id' })).to.include(
      'backend.relations.reportingReportFavorite.account',
    );
    expect(relationError({ from: 'a', one: 'iamAccount' })).to.include('to');
  });

  describe('bridges', () => {
    it('rejects a bridge import outside the requires closure', () => {
      const message = errorOf(production(['common']));

      expect(message)
        .to.include('blueprint/packages/production-planning.yaml')
        .and.to.include('backend.bridges.imports')
        .and.to.include('common');
    });

    it('accepts bridge imports owned by the package or anywhere in its transitive requires closure', () => {
      expect(() => parsePackageManifests(production(['production-planning', 'iam', 'tools']))).to.not.throw();
    });

    it('accepts a bridge import owned by a direct requirement', () => {
      expect(() =>
        parsePackageManifests([
          source('common', { backend: { paths: ['src/@api/common'] } }),
          source('business-partner-portal', {
            backend: { bridges: { imports: ['common'] } },
            requires: ['common'],
          }),
        ]),
      ).to.not.throw();
    });

    it('rejects a provider whose bridge file is not among the backend paths', () => {
      const message = errorOf(withProvider(provider(), ['src/@api/iam']));

      expect(message)
        .to.include('blueprint/packages/identity.yaml')
        .and.to.include('backend.bridges.providers')
        .and.to.include('src/@bridges/providers/account-loader.bridge.ts');
    });

    it('accepts a provider file shipped as a file or under a declared directory', () => {
      expect(() => parsePackageManifests(withProvider(provider()))).to.not.throw();
      expect(() =>
        parsePackageManifests(withProvider(provider(), ['src/@bridges/providers'])),
      ).to.not.throw();
    });

    it('rejects an adapter that is not imported from an adapters barrel, and a token that is', () => {
      const adapter = errorOf(
        withProvider(provider({ adapter: { from: '@bridges/x/index.js', name: 'XAdapter' } })),
      );
      const token = errorOf(
        withProvider(
          provider({ token: { from: '@bridges/x/adapters/index.js', name: 'ACCOUNT_LOADER' } }),
        ),
      );

      expect(adapter).to.include('backend.bridges.providers').and.to.include('adapter.from');
      expect(token).to.include('backend.bridges.providers').and.to.include('token.from');
    });

    it('rejects a provider without a token, an unknown provider field and an unknown bridges field', () => {
      expect(errorOf(withProvider({ name: 'account-loader' }))).to.include('token');
      expect(errorOf(withProvider(provider({ hooks: 'x' })))).to.include('hooks');
      expect(
        errorOf([source('identity', { backend: { bridges: { exports: [] } } })]),
      ).to.include('backend.bridges.exports');
    });
  });

  it('rejects a queue file that is not among the backend paths', () => {
    const message = errorOf([
      source('sap-integration', {
        backend: { paths: ['src/@api/sap-integration'], queues: ['sap-queue.constants'] },
      }),
    ]);

    expect(message)
      .to.include('blueprint/packages/sap-integration.yaml')
      .and.to.include('backend.queues')
      .and.to.include('src/@config/bullmq/sap-queue.constants.ts');
  });

  it('accepts a queue file shipped under a declared directory', () => {
    expect(() =>
      parsePackageManifests([
        source('sap-integration', {
          backend: { paths: ['src/@config/bullmq'], queues: ['sap-queue.constants'] },
        }),
      ]),
    ).to.not.throw();
  });

  it('does not accept the backend composition fields in the frontend half', () => {
    const message = errorOf([
      source('reporting', { frontend: { modules: ['reporting'], paths: [] } }),
    ]);

    expect(message).to.include('frontend.modules');
  });

  it('does not accept the frontend composition fields in the backend half', () => {
    const message = errorOf([source('reporting', { backend: { routes: ['reporting'] } })]);

    expect(message).to.include('backend.routes');
  });
});

describe('frontend composition fields', () => {
  const APPS = 'src/app/domains/admin/apps';
  const frontendOf = (extra: Record<string, unknown>): PackageManifestSource[] => [
    source('reporting', {
      frontend: { paths: [`${APPS}/reporting`], ...extra },
    }),
  ];

  it('types every frontend composition field', () => {
    const [manifest] = parsePackageManifests([
      source('identity', {
        frontend: {
          bindings: [
            {
              adapter: {
                from: './domains/admin/apps/iam/account/adapters',
                name: 'CurrentAccountIamAdapter',
              },
              token: { from: '@aurora/modules/authentication', name: 'CurrentAccountService' },
            },
          ],
          navigation: { navMain: ['iam'] },
          paths: [`${APPS}/iam`],
          routes: ['iam'],
          widgets: ['iam'],
        },
      }),
    ]);

    expect(manifest.frontend.routes).to.deep.equal(['iam']);
    expect(manifest.frontend.navigation).to.deep.equal({ navMain: ['iam'], projects: [] });
    expect(manifest.frontend.widgets).to.deep.equal(['iam']);
    expect(manifest.frontend.bindings[0].token.name).to.equal('CurrentAccountService');
  });

  it('rejects a route of a bounded context the package does not ship', () => {
    const message = errorOf(frontendOf({ routes: ['iam'] }));

    expect(message)
      .to.include('blueprint/packages/reporting.yaml')
      .and.to.include('frontend.routes')
      .and.to.include('iam');
  });

  it('rejects a widget or navigation bounded context the package does not ship', () => {
    expect(errorOf(frontendOf({ widgets: ['iam'] }))).to.include('frontend.widgets');
    expect(
      errorOf(frontendOf({ navigation: { navMain: ['iam'] }, routes: ['reporting'] })),
    ).to.include('frontend.navigation');
  });

  it('accepts a bounded context shipped through a parent directory of its app folder', () => {
    expect(() =>
      parsePackageManifests([
        source('reporting', { frontend: { paths: [APPS], routes: ['reporting'] } }),
      ]),
    ).to.not.throw();
  });

  it('rejects a navigation entry without a route', () => {
    const message = errorOf(frontendOf({ navigation: { navMain: ['reporting'] }, routes: [] }));

    expect(message)
      .to.include('blueprint/packages/reporting.yaml')
      .and.to.include('frontend.navigation')
      .and.to.include('reporting');
  });

  it('rejects an unknown navigation section', () => {
    const message = errorOf(
      frontendOf({ navigation: { navSecondary: ['reporting'] }, routes: ['reporting'] }),
    );

    expect(message)
      .to.include('blueprint/packages/reporting.yaml')
      .and.to.include('frontend.navigation.navSecondary');
  });

  it('rejects a binding whose token is not a framework port', () => {
    const message = errorOf(
      frontendOf({
        bindings: [
          binding({ from: './domains/admin/apps/iam/account', name: 'CurrentAccountService' }),
        ],
      }),
    );

    expect(message)
      .to.include('blueprint/packages/reporting.yaml')
      .and.to.include('frontend.bindings')
      .and.to.include('CurrentAccountService');
  });

  it('rejects a binding whose adapter is not under an owned bounded context app folder', () => {
    const outside = errorOf(
      frontendOf({
        bindings: [
          binding(
            { from: '@aurora/modules/authentication', name: 'CurrentAccountService' },
            { from: './domains/admin/apps/iam/adapters', name: 'IamAdapter' },
          ),
        ],
      }),
    );

    expect(outside).to.include('frontend.bindings').and.to.include('IamAdapter');
  });

  it('rejects malformed bindings and unknown binding fields', () => {
    const token = { from: '@aurora/x', name: 'X' };

    expect(errorOf(frontendOf({ bindings: [{ token }] }))).to.include('adapter');
    expect(
      errorOf(frontendOf({ bindings: [{ ...(binding(token) as object), hooks: 'x' }] })),
    ).to.include('hooks');
  });

  it('rejects two manifests of the set binding the same token, naming both', () => {
    const token = { from: '@aurora/modules/authentication', name: 'CurrentAccountService' };
    const message = errorOf([
      source('identity', {
        frontend: {
          bindings: [
            binding(token, {
              from: './domains/admin/apps/iam/adapters',
              name: 'CurrentAccountIamAdapter',
            }),
          ],
          paths: [`${APPS}/iam`],
        },
      }),
      ...frontendOf({ bindings: [binding(token)] }),
    ]);

    expect(message)
      .to.include('blueprint/packages/identity.yaml')
      .and.to.include('blueprint/packages/reporting.yaml')
      .and.to.include('CurrentAccountService');
  });

  it('rejects frontend composition fields that are not lists of bounded contexts', () => {
    expect(errorOf(frontendOf({ routes: 'reporting' }))).to.include('frontend.routes');
    expect(errorOf(frontendOf({ navigation: ['reporting'] }))).to.include('frontend.navigation');
  });
});
});
