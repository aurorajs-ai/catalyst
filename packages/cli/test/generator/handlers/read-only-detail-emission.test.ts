/**
 * A module that excludes every write operation of the `ui` layer but keeps `findById`
 * gets a read-only detail: a `:id` route, a row click-through in the list and a detail
 * component with no form, no save and no mutation. The stored expectation under
 * `__fixtures__/read-only-detail-baseline/` is the emitted frontend of such a module;
 * stored files carry a `.golden` suffix so the test tsconfig and the linters ignore them.
 */

import { expect } from 'chai';
import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';

import type { ModuleDefinitionSchema } from '../../../src/generator/domain/model.ts';

import { emitModule, type EmittedFiles } from '../../helpers/module-emission.ts';

const BASELINE_DIR = path.join(
  path.dirname(fileURLToPath(import.meta.url)),
  '__fixtures__',
  'read-only-detail-baseline',
);
const GOLDEN_SUFFIX = '.golden';
const FEATURES = 'src/app/domains/admin/apps/auditing/change-log/features';
const DATA_ACCESS = 'src/app/domains/admin/apps/auditing/change-log/data-access';

const WRITE_OPERATIONS = ['create', 'createBatch', 'update', 'updateById'];
const ROW_DELETE = ['delete', 'deleteById'];

function schemaWith(excludedOperations: string[]): ModuleDefinitionSchema {
  return {
    aggregateName: 'AuditingChangeLog',
    aggregateProperties: [
      { name: 'id', nullable: false, primaryKey: true, type: 'id' },
      {
        enumOptions: ['CREATED', 'UPDATED'],
        name: 'event',
        nullable: false,
        type: 'enum',
      },
      { maxLength: 255, name: 'modelName', nullable: false, type: 'varchar' },
      { name: 'oldValue', nullable: true, type: 'jsonb' },
      { name: 'createdAt', nullable: false, type: 'dateTime' },
    ],
    boundedContextName: 'auditing',
    excludedOperations,
    front: { displayField: 'modelName' },
    hasOAuth: false,
    hasTenant: false,
    moduleName: 'change-log',
    moduleNames: 'change-logs',
  } as unknown as ModuleDefinitionSchema;
}

function readBaseline(): EmittedFiles {
  const stored: EmittedFiles = {};
  const walk = (current: string): void => {
    for (const entry of fs.readdirSync(current, { withFileTypes: true })) {
      const absolute = path.join(current, entry.name);
      if (entry.isDirectory()) walk(absolute);
      else {
        const relative = path.relative(BASELINE_DIR, absolute).split(path.sep).join('/');
        stored[relative.slice(0, -GOLDEN_SUFFIX.length)] = fs.readFileSync(absolute, 'utf8');
      }
    }
  };
  walk(BASELINE_DIR);

  return stored;
}

const frontOnly = (files: EmittedFiles): EmittedFiles =>
  Object.fromEntries(
    Object.entries(files).filter(
      ([file]) => file.startsWith('src/app/domains/') || file.startsWith('public/i18n/'),
    ),
  );

describe('read-only detail emission (create, createBatch, update and updateById excluded from ui)', () => {
  let emitted: EmittedFiles;

  before(async () => {
    emitted = await emitModule(schemaWith([...WRITE_OPERATIONS, ...ROW_DELETE]));
  });

  it('writes no form component', () => {
    expect(emitted).to.not.have.property(`${FEATURES}/change-log-form.component.ts`);
    expect(emitted).to.have.property(`${FEATURES}/change-log-detail.component.ts`);
  });

  it('the detail shows the record with a back action and nothing that writes', () => {
    const detail = emitted[`${FEATURES}/change-log-detail.component.ts`];
    expect(detail).to.include('onBack()');
    expect(detail).to.not.include('ChangeLogFormComponent');
    expect(detail).to.not.include('onSave');
    expect(detail).to.not.include("t('Save')");
    expect(detail).to.not.include('shell.save');
    expect(detail).to.not.include('mode()');
  });

  it('the detail renders one read-only row per property of the record', () => {
    const detail = emitted[`${FEATURES}/change-log-detail.component.ts`];
    for (const field of ['event', 'modelName', 'oldValue', 'createdAt']) {
      expect(detail, field).to.include(`item()?.${field}`);
    }
  });

  it('the features barrel exports the detail and not the form', () => {
    const barrel = emitted[`${FEATURES}/index.ts`];
    expect(barrel).to.include('ChangeLogDetailComponent');
    expect(barrel).to.not.include('change-log-form.component');
  });

  it('the resolvers emit the detail resolver and no new resolver', () => {
    const resolvers = emitted[`${DATA_ACCESS}/change-log.resolvers.ts`];
    expect(resolvers).to.include('changeLogDetailResolver');
    expect(resolvers).to.not.include('changeLogNewResolver');
  });

  it('the routes reach the detail by id and offer no new or edit route', () => {
    const routes = emitted['src/app/domains/admin/apps/auditing/auditing.routes.ts'];
    expect(routes).to.include("path: 'change-log/:id'");
    expect(routes).to.include('changeLogDetailResolver');
    expect(routes).to.not.include('change-log/new');
    expect(routes).to.not.include('change-log/edit');
  });

  it('the list opens the detail from a View action of the row menu, not from a row click', () => {
    const list = emitted[`${FEATURES}/change-log-list.component.ts`];
    expect(list).to.include('ChangeLogListActionsCell');
    expect(list).to.include('onRequestView: (changeLog: AuditingChangeLog) => this.onOpen(changeLog)');
    expect(list).to.include("this.router.navigate(['/auditing/change-log', changeLog.id])");
    expect(list).to.not.include('rowClick');
    expect(list).to.not.include('onRequestEdit');
    expect(list).to.not.include('onRequestDelete');
  });

  it('the actions cell holds only View', () => {
    const cell = emitted[`${FEATURES}/change-log-list-actions-cell.component.ts`];
    expect(cell).to.include('lucideEye');
    expect(cell).to.include("{{ t('View') }}");
    expect(cell).to.include('(click)="onView()"');
    expect(cell).to.not.include('onEdit');
    expect(cell).to.not.include('onDelete');
    expect(emitted[`${FEATURES}/index.ts`]).to.include('change-log-list-actions-cell.component');
  });

  it('emits exactly the stored frontend, file by file', () => {
    const baseline = readBaseline();
    const actual = frontOnly(emitted);
    expect(Object.keys(actual).sort()).to.deep.equal(Object.keys(baseline).sort());
    for (const [file, content] of Object.entries(baseline)) {
      expect(actual[file], file).to.equal(content);
    }
  });

  for (const kept of WRITE_OPERATIONS) {
    it(`keeps the editable detail when ${kept} is not excluded`, async () => {
      const files = await emitModule(schemaWith([...ROW_DELETE, ...WRITE_OPERATIONS.filter((op) => op !== kept)]));
      expect(files[`${FEATURES}/change-log-detail.component.ts`]).to.not.include('onBack()');
      expect(files[`${FEATURES}/change-log-list.component.ts`] ?? '').to.not.include('onRequestView');
    });
  }
});
