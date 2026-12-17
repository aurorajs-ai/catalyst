/**
 * Backend codegen — generated transports carry no request auditing metadata
 * (add-transactional-data-auditing, task 3.3).
 *
 * Whatever the module's `auditing` block declares, CRUD and additional-API resolvers and controllers
 * emit no `@Auditing()` parameter, no `AuditingMeta` and no `repositoryOptions: { auditing }`: the
 * audit identity is read from the request context by the repository, not passed by the transport.
 * The real generators run against a throwaway project, so the assertions read what lands on disk.
 */

import { expect } from 'chai';

import type { ModuleDefinitionSchema } from '../../../src/generator/domain/model.js';

import { render } from '../../../src/generator/engine/template-engine.js';
import { emitModule, type EmittedFiles } from '../../helpers/module-emission.js';

const ADDITIONAL_API = {
  mutation: { httpMethod: 'post', path: '/iam/audit-sample/process/single', resolverType: 'mutation' },
  query: { httpMethod: 'get', path: '/iam/audit-sample/get/summary', resolverType: 'query' },
} as const;
const ADDITIONAL_TEMPLATES = [
  'backend/additional-@api/__module_name__/resolvers/__additional_api_name__.resolver.ts.eta',
  'backend/additional-@api/__module_name__/controllers/__additional_api_name__.controller.ts.eta',
];

function schemaWith(auditing: ModuleDefinitionSchema['auditing']): ModuleDefinitionSchema {
  return {
    aggregateName: 'IamAuditSample',
    aggregateProperties: [
      { name: 'id', nullable: false, primaryKey: true, type: 'id' },
      { maxLength: 120, name: 'name', nullable: false, type: 'varchar' },
    ],
    auditing,
    // The removed key: a template still reading it would emit `@Auditing()` for an audited module.
    ...({ hasAuditing: auditing?.isActive } as object),
    boundedContextName: 'iam',
    front: { detailMode: 'view' },
    hasOAuth: false,
    hasTenant: false,
    moduleName: 'audit-sample',
    moduleNames: 'audit-samples',
  };
}

const transports = (files: EmittedFiles): string[] =>
  Object.keys(files).filter(
    (file) =>
      file.startsWith('src/@api/iam/audit-sample/') && (file.includes('/resolvers/') || file.includes('/controllers/')),
  );

describe('backend codegen — transports emit no request auditing metadata', () => {
  const cases: [string, ModuleDefinitionSchema['auditing']][] = [
    ['an audited module', { excludedFields: [], isActive: true, maskedFields: [] }],
    ['a non-audited module', undefined],
  ];

  for (const [label, auditing] of cases) {
    describe(label, () => {
      let files: EmittedFiles;

      before(async () => {
        files = await emitModule(schemaWith(auditing));
      });

      it('emits resolvers and controllers for the write operations', () => {
        const names = transports(files).join('\n');

        for (const slug of ['create-audit-sample', 'update-audit-sample-by-id', 'delete-audit-sample-by-id', 'upsert-audit-sample']) {
          expect(names, slug).to.contain(slug);
        }

      });

      it('mentions neither @Auditing nor AuditingMeta in any transport', () => {
        for (const file of transports(files)) {
          expect(files[file], file).to.not.match(/\bAuditing(Meta)?\b/);
        }
      });

      it('forwards no repositoryOptions auditing and keeps the timezone', () => {
        for (const file of transports(files)) {
          expect(files[file], file).to.not.match(/repositoryOptions:\s*\{\s*auditing/);
        }

        expect(files['src/@api/iam/audit-sample/resolvers/iam-update-audit-sample-by-id.resolver.ts']).to.match(
          /timezone,/,
        );
      });
    });
  }

  describe('additional APIs of an audited module', () => {
    for (const kind of ['mutation', 'query'] as const) {
      for (const template of ADDITIONAL_TEMPLATES) {
        it(`emits no auditing metadata (${kind}, ${template.includes('resolvers') ? 'resolver' : 'controller'})`, () => {
          const out = render(template, {
            currentAdditionalApi: ADDITIONAL_API[kind],
            schema: schemaWith({ excludedFields: [], isActive: true, maskedFields: [] }),
          });

          expect(out).to.contain('timezone');
          expect(out).to.not.match(/\bAuditing(Meta)?\b/);
          expect(out).to.not.match(/repositoryOptions:\s*\{\s*auditing/);
        });
      }
    }
  });
});
