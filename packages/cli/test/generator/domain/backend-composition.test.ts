import { expect } from 'chai';

import {
  BACKEND_COMPOSITION_PATHS,
  generateBackendComposition,
} from '../../../src/generator/domain/backend-composition.ts';
import {
  type PackageManifest,
  parsePackageManifests,
} from '../../../src/generator/domain/package-manifest.ts';

const GENERATED_FILES_WITH_DEVELOPER_COUNTERPART = `/**
 * @aurora-catalyst-generated
 * @source blueprint/packages
 *
 * Composed from the installed package manifests on every render. Register project entries in
 * project.composition.ts instead of editing this file.
 */
`;

const GENERATED_BARREL = `/**
 * @aurora-catalyst-generated
 * @source blueprint/packages
 *
 * Composed from the installed package manifests on every render; it has no developer counterpart.
 */
`;

function appModule(packageImports: string, packageModules: string): string {
  return `${GENERATED_FILES_WITH_DEVELOPER_COUNTERPART}${packageImports}import { CoreModule } from '@aurora/core.module.js';
import {
  AuthenticationModule,
  HandlerRegistryModule,
  HealthModule,
} from '@aurora/modules/index.js';
import { ManualModule } from '@aurora/modules/manual/index.js';
import { BridgesModule } from '@bridges/bridges.module.js';
import {
  auroraDrizzleRelations,
  auroraDrizzleSchema,
  auroraFieldSchemas,
  DrizzleMigrationsModule,
} from '@config/drizzle/index.js';
import { Module } from '@nestjs/common';
import { AppController } from './app.controller.js';
import { AppService } from './app.service.js';
import { projectModules } from './project.composition.js';

@Module({
  imports: [
    // HR-PORTS-001: app.module.ts is the ONE composition root allowed to know about every BC's
    // schema/relations. It assembles them (via \`@config/drizzle\`, NOT \`@aurora/\`) and hands the
    // merged \`{ schema, relations }\` into CoreModule.forRoot(), so \`@aurora/\` stays
    // wholesale-replaceable with zero app-specific knowledge.
    CoreModule.forRoot({
      relations: auroraDrizzleRelations,
      schema: auroraDrizzleSchema,
      // Activates the masked-property query guard. EVERY aggregate is registered, not only the
      // ones declaring a secret: the guard follows relation edges through the PARENT's schema, so
      // an unregistered parent leaves every masked child behind it queryable.
      maskedPropertySchemas: auroraFieldSchemas,
    }),
    DrizzleMigrationsModule,
    AuthenticationModule,
    BridgesModule,
    HandlerRegistryModule,
    HealthModule,
    ManualModule,
${packageModules}    ...projectModules,
  ],
  controllers: [AppController],
  providers: [AppService],
})
export class AppModule {}
`;
}

const BRIDGES_DOC = `/**
 * Composition root for cross-bounded-context dependencies (zero-leak variant).
 *
 * Imports the supplier modules whose adapters live in their own @bridges/<bc>/<module>/adapters/
 * folders, and registers the bridge entries that bind port tokens to adapters through
 * \`useExisting\`. Exception (HR-BRIDGES-004, E3): an adapter whose supplier ships in a package
 * installable without its consumer lives in the consumer's @bridges/ and is provided here.
 *
 * Consumers inject ports via \`@Inject(<TOKEN>)\` without importing the supplier module; only the
 * tokens are exported (HR-BRIDGES-004).
 *
 * \`AuthenticationModule\` gives access to the exported \`AuthenticationCacheInvalidatorAdapter\`.
 *
 * See \`.claude/skills/catalyst-cross-bounded-context-ports/SKILL.md\` for the full pattern.
 */
`;

const DRIZZLE_DOC = `/**
 * Cross-BC relations of the package-owned bounded contexts (HR-BRIDGES-004, E2), generated from the
 * \`relations\` of the package manifests. The relations of a project-owned bounded context live in
 * \`projectCrossBcRelations\` of \`project.composition.ts\`, which \`catalyst generate\` maintains.
 * Neither goes in a \`<bc>.relations.ts\`: it resolves \`defineRelations\` over its own schema, so a
 * relation to another BC's table is inexpressible there, and RQB v2 resolves the relations object
 * once, at the call site that declares the merged schema. Every bounded context's tables live in ONE
 * Postgres database behind ONE Drizzle engine; a context split would have to unwind every entry.
 */
`;

const FIELD_SCHEMAS_DOC = `/**
 * Assembly point of \`aggregateName\` -> \`FieldSchema[]\`, forwarded through \`CoreModule.forRoot()\` to
 * the masked-property query guard. Every aggregate is registered, not only those declaring a
 * secret: the guard walks relation edges through the PARENT's schema, so an unregistered parent
 * leaves every masked child behind it queryable. Each key is the \`aggregateName\` of the generated
 * repository; imports go through each module's public \`domain\` barrel. It lives in @config/
 * because it imports from \`@app/**\` (HR-PORTS-001).
 */
`;

const MCP_MODULES_DOC = `/**
 * Assembly point of the MCP module entries (\`hasMcp: true\`) the MCP server lists: the entries of your
 * own modules, registered by \`catalyst generate\` in \`projectMcpModules\` of \`project.composition.ts\`.
 */
`;

function bridgesModule(topImports: string, moduleBody: string): string {
  return `${GENERATED_FILES_WITH_DEVELOPER_COUNTERPART}${topImports}
${BRIDGES_DOC}@Global()
@Module({
${moduleBody}})
export class BridgesModule {}
`;
}

function source(name: string, content: Record<string, unknown>) {
  return {
    content: { kind: 'framework', label: name, name, ...content },
    file: `blueprint/packages/${name}.yaml`,
  };
}

function manifestSet(): PackageManifest[] {
  return parsePackageManifests([
    source('reporting', {
      backend: {
        aggregates: {
          reporting: ['report', { customFields: true, name: 'report-favorite' }],
        },
        bridges: {
          imports: ['reporting', 'iam'],
          providers: [
            {
              adapter: {
                from: '@bridges/reporting/account/adapters/index.js',
                name: 'IamAccountReaderAdapter',
              },
              name: 'reporting-account-reader',
              token: {
                from: '@bridges/reporting/account/index.js',
                name: 'REPORTING_ACCOUNT_READER',
              },
            },
          ],
        },
        modules: ['reporting'],
        paths: [
          'src/@api/reporting',
          'src/@app/reporting',
          'src/@bridges/providers/reporting-account-reader.bridge.ts',
          'src/@config/bullmq/reporting-queue.constants.ts',
          'src/@config/bullmq/reporting-queue.module.ts',
        ],
        queues: ['reporting-queue.constants', 'reporting-queue.module'],
        relations: {
          reportingReport: {
            favorites: {
              from: 'id',
              many: 'iamAccount',
              through: {
                from: 'reportId',
                table: 'reportingReportFavorite',
                to: 'accountId',
              },
              to: 'id',
            },
          },
          reportingReportFavorite: {
            account: { from: 'accountId', one: 'iamAccount', to: 'id' },
          },
        },
      },
      requires: ['identity'],
    }),
    source('identity', {
      backend: {
        aggregates: { iam: ['account', 'tenant'] },
        bridges: {
          imports: ['iam'],
          providers: [
            {
              name: 'account-loader',
              token: { from: '@aurora/modules/index.js', name: 'ACCOUNT_LOADER' },
            },
          ],
        },
        modules: ['iam'],
        paths: [
          'src/@api/iam',
          'src/@app/iam',
          'src/@bridges/providers/account-loader.bridge.ts',
        ],
      },
    }),
  ]);
}

describe('generateBackendComposition', () => {
  describe('empty package set', () => {
    const files = generateBackendComposition([]);

    it('emits exactly the seven backend composition files', () => {
      expect(Object.keys(files)).to.have.members([...BACKEND_COMPOSITION_PATHS]);
      expect(BACKEND_COMPOSITION_PATHS).to.have.lengthOf(7);
    });

    it('generates app.module.ts', () => {
      expect(files['src/app.module.ts']).to.equal(appModule('', ''));
    });

    it('generates bridges.module.ts', () => {
      expect(files['src/@bridges/bridges.module.ts']).to.equal(
        bridgesModule(
          `import { AuthenticationModule } from '@aurora/modules/index.js';
import { Global, Module } from '@nestjs/common';
import { projectBridges } from '../project.composition.js';
`,
          `  imports: [AuthenticationModule, ...projectBridges.imports],
  providers: [...projectBridges.providers],
  exports: [...projectBridges.exports],
`,
        ),
      );
    });

    it('generates an empty providers barrel', () => {
      expect(files['src/@bridges/providers/index.ts']).to.equal(
        `${GENERATED_BARREL}export {};\n`,
      );
    });

    it('generates aurora-drizzle-schema.ts', () => {
      expect(files['src/@config/drizzle/aurora-drizzle-schema.ts']).to.equal(
        `${GENERATED_FILES_WITH_DEVELOPER_COUNTERPART}import { defineRelationsPart } from 'drizzle-orm';
import { projectDrizzleRelations, projectDrizzleSchema } from '../../project.composition.js';

export const auroraDrizzleSchema = {
  ...projectDrizzleSchema,
};

${DRIZZLE_DOC}const crossBcRelations = defineRelationsPart(auroraDrizzleSchema, (r) => ({}));

export const auroraDrizzleRelations = {
  ...projectDrizzleRelations,
};
`,
      );
    });

    it('generates aurora-field-schemas.ts', () => {
      expect(files['src/@config/drizzle/aurora-field-schemas.ts']).to.equal(
        `${GENERATED_FILES_WITH_DEVELOPER_COUNTERPART}import { FieldSchema } from '@aurorajs.dev/core-back';
import { projectFieldSchemas, projectMcpModules } from '../../project.composition.js';

${FIELD_SCHEMAS_DOC}export const auroraFieldSchemas: Record<string, FieldSchema[]> = {
  ...projectFieldSchemas,
};

${MCP_MODULES_DOC}export const auroraMcpModules = [...projectMcpModules];
`,
      );
    });

    it('generates an empty queue barrel', () => {
      expect(files['src/@config/bullmq/index.ts']).to.equal(
        `${GENERATED_BARREL}export {};\n`,
      );
    });
  });

  describe('two-package set', () => {
    const files = generateBackendComposition(manifestSet());

    it('generates app.module.ts with the modules of the required package first', () => {
      expect(files['src/app.module.ts']).to.equal(
        appModule(
          `import { IamModule } from '@api/iam/iam.module.js';
import { ReportingModule } from '@api/reporting/reporting.module.js';
`,
          '    IamModule,\n    ReportingModule,\n',
        ),
      );
    });

    it('generates bridges.module.ts, importing a shared bounded context once', () => {
      expect(files['src/@bridges/bridges.module.ts']).to.equal(
        bridgesModule(
          `import { IamModule } from '@api/iam/iam.module.js';
import { ReportingModule } from '@api/reporting/reporting.module.js';
import { ACCOUNT_LOADER, AuthenticationModule } from '@aurora/modules/index.js';
import { accountLoaderBridge, reportingAccountReaderBridge } from '@bridges/providers/index.js';
import { IamAccountReaderAdapter } from '@bridges/reporting/account/adapters/index.js';
import { REPORTING_ACCOUNT_READER } from '@bridges/reporting/account/index.js';
import { Global, Module } from '@nestjs/common';
import { projectBridges } from '../project.composition.js';
`,
          `  imports: [AuthenticationModule, IamModule, ReportingModule, ...projectBridges.imports],
  providers: [
    accountLoaderBridge,
    IamAccountReaderAdapter,
    reportingAccountReaderBridge,
    ...projectBridges.providers,
  ],
  exports: [ACCOUNT_LOADER, REPORTING_ACCOUNT_READER, ...projectBridges.exports],
`,
        ),
      );
    });

    it('generates the providers barrel in manifest order', () => {
      expect(files['src/@bridges/providers/index.ts']).to.equal(
        `${GENERATED_BARREL}export * from './account-loader.bridge.js';
export * from './reporting-account-reader.bridge.js';
`,
      );
    });

    it('generates aurora-drizzle-schema.ts with the cross-BC relations and per-key overrides', () => {
      expect(files['src/@config/drizzle/aurora-drizzle-schema.ts']).to.equal(
        `${GENERATED_FILES_WITH_DEVELOPER_COUNTERPART}import { iamRelations, iamSchema } from '@app/iam/iam.relations.js';
import { reportingRelations, reportingSchema } from '@app/reporting/reporting.relations.js';
import { defineRelationsPart } from 'drizzle-orm';
import { projectDrizzleRelations, projectDrizzleSchema } from '../../project.composition.js';

export const auroraDrizzleSchema = {
  ...iamSchema,
  ...reportingSchema,
  ...projectDrizzleSchema,
};

${DRIZZLE_DOC}const crossBcRelations = defineRelationsPart(auroraDrizzleSchema, (r) => ({
  reportingReport: {
    favorites: r.many.iamAccount({
      from: r.reportingReport.id.through(r.reportingReportFavorite.reportId),
      to: r.iamAccount.id.through(r.reportingReportFavorite.accountId),
    }),
  },
  reportingReportFavorite: {
    account: r.one.iamAccount({
      from: r.reportingReportFavorite.accountId,
      to: r.iamAccount.id,
    }),
  },
}));

export const auroraDrizzleRelations = {
  ...iamRelations,
  ...reportingRelations,
  reportingReport: {
    ...reportingRelations.reportingReport,
    relations: {
      ...reportingRelations.reportingReport.relations,
      ...crossBcRelations.reportingReport.relations,
    },
  },
  reportingReportFavorite: {
    ...reportingRelations.reportingReportFavorite,
    relations: {
      ...reportingRelations.reportingReportFavorite.relations,
      ...crossBcRelations.reportingReportFavorite.relations,
    },
  },
  ...projectDrizzleRelations,
};
`,
      );
    });

    it('generates aurora-field-schemas.ts including the custom-field-value aggregate', () => {
      expect(files['src/@config/drizzle/aurora-field-schemas.ts']).to.equal(
        `${GENERATED_FILES_WITH_DEVELOPER_COUNTERPART}import { IamAccountFieldSchema } from '@app/iam/account/domain/index.js';
import { IamTenantFieldSchema } from '@app/iam/tenant/domain/index.js';
import {
  ReportingReportFavoriteCustomFieldValueFieldSchema,
  ReportingReportFavoriteFieldSchema,
} from '@app/reporting/report-favorite/domain/index.js';
import { ReportingReportFieldSchema } from '@app/reporting/report/domain/index.js';
import { FieldSchema } from '@aurorajs.dev/core-back';
import { projectFieldSchemas, projectMcpModules } from '../../project.composition.js';

${FIELD_SCHEMAS_DOC}export const auroraFieldSchemas: Record<string, FieldSchema[]> = {
  IamAccount: IamAccountFieldSchema,
  IamTenant: IamTenantFieldSchema,
  ReportingReport: ReportingReportFieldSchema,
  ReportingReportFavorite: ReportingReportFavoriteFieldSchema,
  ReportingReportFavoriteCustomFieldValue: ReportingReportFavoriteCustomFieldValueFieldSchema,
  ...projectFieldSchemas,
};

${MCP_MODULES_DOC}export const auroraMcpModules = [...projectMcpModules];
`,
      );
    });

    it('generates the queue barrel', () => {
      expect(files['src/@config/bullmq/index.ts']).to.equal(
        `${GENERATED_BARREL}export * from './reporting-queue.constants.js';
export * from './reporting-queue.module.js';
`,
      );
    });

    it('is byte-identical for any input order of the same set', () => {
      const manifests = manifestSet();

      expect(generateBackendComposition([...manifests].reverse())).to.deep.equal(
        generateBackendComposition(manifests),
      );
    });
  });

  it('breaks a long relation call across lines and wraps a long property value, as Prettier does', () => {
    const [manifest] = parsePackageManifests([
      {
        content: {
          backend: {
            aggregates: { automation: ['state-machine-transition', 'state-machine-transition-role'] },
            paths: ['src/@api/automation', 'src/@app/automation'],
            relations: {
              automationStateMachineTransition: {
                roles: {
                  from: 'id',
                  many: 'iamRole',
                  through: {
                    from: 'stateMachineTransitionId',
                    table: 'automationStateMachineTransitionRole',
                    to: 'roleId',
                  },
                  to: 'id',
                },
              },
            },
          },
          kind: 'framework',
          label: 'automation',
          name: 'automation',
        },
        file: 'blueprint/packages/automation.yaml',
      },
    ]);
    const schema = generateBackendComposition([manifest])[
      'src/@config/drizzle/aurora-drizzle-schema.ts'
    ];

    expect(schema).to.include(`    roles: r.many.iamRole({
      from: r.automationStateMachineTransition.id.through(
        r.automationStateMachineTransitionRole.stateMachineTransitionId,
      ),
      to: r.iamRole.id.through(r.automationStateMachineTransitionRole.roleId),
    }),`);
  });

  it('renders a many relation without a through table as plain from and to columns', () => {
    const [manifest] = parsePackageManifests([
      source('automation', {
        backend: {
          aggregates: { automation: ['state-machine-history'] },
          paths: ['src/@api/automation', 'src/@app/automation'],
          relations: {
            automationStateMachineHistory: {
              histories: {
                from: 'id',
                many: 'automationStateMachineHistory',
                to: 'itemId',
              },
            },
          },
        },
      }),
    ]);
    const schema = generateBackendComposition([manifest])[
      'src/@config/drizzle/aurora-drizzle-schema.ts'
    ];

    expect(schema).to.include(`    histories: r.many.automationStateMachineHistory({
      from: r.automationStateMachineHistory.id,
      to: r.automationStateMachineHistory.itemId,
    }),`);
  });
});
