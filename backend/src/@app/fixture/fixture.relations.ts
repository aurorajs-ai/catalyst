/**
 * @aurora-catalyst-generated
 * @source blueprint/fixture
 */
import {
  fixtureCustomFieldChildCustomFieldValueTable,
  fixtureCustomFieldChildTable,
} from '@app/fixture/custom-field-child/index.js';
import {
  fixtureCustomFieldParentCustomFieldValueTable,
  fixtureCustomFieldParentI18nTable,
  fixtureCustomFieldParentTable,
} from '@app/fixture/custom-field-parent/index.js';
import { fixtureStatefulItemTable } from '@app/fixture/stateful-item/index.js';
import { defineRelations } from 'drizzle-orm';

export const fixtureSchema = {
  fixtureCustomFieldParent: fixtureCustomFieldParentTable,
  fixtureCustomFieldParentCustomFieldValue: fixtureCustomFieldParentCustomFieldValueTable,
  fixtureCustomFieldParentI18n: fixtureCustomFieldParentI18nTable,
  fixtureCustomFieldChild: fixtureCustomFieldChildTable,
  fixtureCustomFieldChildCustomFieldValue: fixtureCustomFieldChildCustomFieldValueTable,
  fixtureStatefulItem: fixtureStatefulItemTable,
};

export const fixtureRelations = defineRelations(fixtureSchema, (r) => ({
  fixtureCustomFieldParent: {
    children: r.many.fixtureCustomFieldChild({
      from: r.fixtureCustomFieldParent.id,
      to: r.fixtureCustomFieldChild.parentId,
    }),
    customFieldValues: r.many.fixtureCustomFieldParentCustomFieldValue({
      from: r.fixtureCustomFieldParent.id,
      to: r.fixtureCustomFieldParentCustomFieldValue.customFieldParentId,
    }),
    customFieldParentI18n: r.many.fixtureCustomFieldParentI18n({
      from: r.fixtureCustomFieldParent.id,
      to: r.fixtureCustomFieldParentI18n.customFieldParentId,
    }),
  },
  fixtureCustomFieldParentCustomFieldValue: {
    customFieldParent: r.one.fixtureCustomFieldParent(),
  },
  fixtureCustomFieldParentI18n: {
    customFieldParent: r.one.fixtureCustomFieldParent(),
  },
  fixtureCustomFieldChild: {
    parent: r.one.fixtureCustomFieldParent({
      from: r.fixtureCustomFieldChild.parentId,
      to: r.fixtureCustomFieldParent.id,
    }),
    customFieldValues: r.many.fixtureCustomFieldChildCustomFieldValue({
      from: r.fixtureCustomFieldChild.id,
      to: r.fixtureCustomFieldChildCustomFieldValue.customFieldChildId,
    }),
  },
  fixtureCustomFieldChildCustomFieldValue: {
    customFieldChild: r.one.fixtureCustomFieldChild(),
  },
  fixtureStatefulItem: {},
}));
