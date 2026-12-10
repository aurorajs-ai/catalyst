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
import { fixtureLargeCatalogItemTable } from '@app/fixture/large-catalog-item/index.js';
import { fixtureRelationHostDialogAsyncMultipleItemTable } from '@app/fixture/relation-host-dialog-async-multiple-item/index.js';
import { fixtureRelationHostDialogMultipleSearchItemTable } from '@app/fixture/relation-host-dialog-multiple-search-item/index.js';
import { fixtureRelationHostDialogMultipleSelectItemTable } from '@app/fixture/relation-host-dialog-multiple-select-item/index.js';
import { fixtureRelationHostDialogTable } from '@app/fixture/relation-host-dialog/index.js';
import { fixtureRelationHostViewAsyncMultipleItemTable } from '@app/fixture/relation-host-view-async-multiple-item/index.js';
import { fixtureRelationHostViewGridMultipleItemTable } from '@app/fixture/relation-host-view-grid-multiple-item/index.js';
import { fixtureRelationHostViewMultipleSearchItemTable } from '@app/fixture/relation-host-view-multiple-search-item/index.js';
import { fixtureRelationHostViewMultipleSelectItemTable } from '@app/fixture/relation-host-view-multiple-select-item/index.js';
import { fixtureRelationHostViewTable } from '@app/fixture/relation-host-view/index.js';
import { fixtureSmallCatalogItemTable } from '@app/fixture/small-catalog-item/index.js';
import { fixtureStatefulItemTable } from '@app/fixture/stateful-item/index.js';
import { defineRelations } from 'drizzle-orm';

export const fixtureSchema = {
  fixtureCustomFieldParent: fixtureCustomFieldParentTable,
  fixtureCustomFieldParentCustomFieldValue: fixtureCustomFieldParentCustomFieldValueTable,
  fixtureCustomFieldParentI18n: fixtureCustomFieldParentI18nTable,
  fixtureCustomFieldChild: fixtureCustomFieldChildTable,
  fixtureCustomFieldChildCustomFieldValue: fixtureCustomFieldChildCustomFieldValueTable,
  fixtureStatefulItem: fixtureStatefulItemTable,
  fixtureSmallCatalogItem: fixtureSmallCatalogItemTable,
  fixtureLargeCatalogItem: fixtureLargeCatalogItemTable,
  fixtureRelationHostView: fixtureRelationHostViewTable,
  fixtureRelationHostViewMultipleSelectItem: fixtureRelationHostViewMultipleSelectItemTable,
  fixtureRelationHostViewMultipleSearchItem: fixtureRelationHostViewMultipleSearchItemTable,
  fixtureRelationHostViewAsyncMultipleItem: fixtureRelationHostViewAsyncMultipleItemTable,
  fixtureRelationHostViewGridMultipleItem: fixtureRelationHostViewGridMultipleItemTable,
  fixtureRelationHostDialog: fixtureRelationHostDialogTable,
  fixtureRelationHostDialogMultipleSelectItem: fixtureRelationHostDialogMultipleSelectItemTable,
  fixtureRelationHostDialogMultipleSearchItem: fixtureRelationHostDialogMultipleSearchItemTable,
  fixtureRelationHostDialogAsyncMultipleItem: fixtureRelationHostDialogAsyncMultipleItemTable,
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
  fixtureSmallCatalogItem: {},
  fixtureLargeCatalogItem: {},
  fixtureRelationHostView: {
    selectItem: r.one.fixtureSmallCatalogItem({
      from: r.fixtureRelationHostView.selectItemId,
      to: r.fixtureSmallCatalogItem.id,
    }),
    searchItem: r.one.fixtureLargeCatalogItem({
      from: r.fixtureRelationHostView.searchItemId,
      to: r.fixtureLargeCatalogItem.id,
    }),
    asyncItem: r.one.fixtureLargeCatalogItem({
      from: r.fixtureRelationHostView.asyncItemId,
      to: r.fixtureLargeCatalogItem.id,
    }),
    gridItem: r.one.fixtureLargeCatalogItem({
      from: r.fixtureRelationHostView.gridItemId,
      to: r.fixtureLargeCatalogItem.id,
    }),
    multipleSelectItems: r.many.fixtureSmallCatalogItem({
      from: r.fixtureRelationHostView.id.through(
        r.fixtureRelationHostViewMultipleSelectItem.relationHostViewId,
      ),
      to: r.fixtureSmallCatalogItem.id.through(
        r.fixtureRelationHostViewMultipleSelectItem.multipleSelectItemId,
      ),
    }),
    multipleSearchItems: r.many.fixtureLargeCatalogItem({
      from: r.fixtureRelationHostView.id.through(
        r.fixtureRelationHostViewMultipleSearchItem.relationHostViewId,
      ),
      to: r.fixtureLargeCatalogItem.id.through(
        r.fixtureRelationHostViewMultipleSearchItem.multipleSearchItemId,
      ),
    }),
    asyncMultipleItems: r.many.fixtureLargeCatalogItem({
      from: r.fixtureRelationHostView.id.through(
        r.fixtureRelationHostViewAsyncMultipleItem.relationHostViewId,
      ),
      to: r.fixtureLargeCatalogItem.id.through(
        r.fixtureRelationHostViewAsyncMultipleItem.asyncMultipleItemId,
      ),
    }),
    gridMultipleItems: r.many.fixtureLargeCatalogItem({
      from: r.fixtureRelationHostView.id.through(
        r.fixtureRelationHostViewGridMultipleItem.relationHostViewId,
      ),
      to: r.fixtureLargeCatalogItem.id.through(
        r.fixtureRelationHostViewGridMultipleItem.gridMultipleItemId,
      ),
    }),
  },
  fixtureRelationHostViewMultipleSelectItem: {
    relationHostView: r.one.fixtureRelationHostView({
      from: r.fixtureRelationHostViewMultipleSelectItem.relationHostViewId,
      to: r.fixtureRelationHostView.id,
    }),
    multipleSelectItem: r.one.fixtureSmallCatalogItem({
      from: r.fixtureRelationHostViewMultipleSelectItem.multipleSelectItemId,
      to: r.fixtureSmallCatalogItem.id,
    }),
  },
  fixtureRelationHostViewMultipleSearchItem: {
    relationHostView: r.one.fixtureRelationHostView({
      from: r.fixtureRelationHostViewMultipleSearchItem.relationHostViewId,
      to: r.fixtureRelationHostView.id,
    }),
    multipleSearchItem: r.one.fixtureLargeCatalogItem({
      from: r.fixtureRelationHostViewMultipleSearchItem.multipleSearchItemId,
      to: r.fixtureLargeCatalogItem.id,
    }),
  },
  fixtureRelationHostViewAsyncMultipleItem: {
    relationHostView: r.one.fixtureRelationHostView({
      from: r.fixtureRelationHostViewAsyncMultipleItem.relationHostViewId,
      to: r.fixtureRelationHostView.id,
    }),
    asyncMultipleItem: r.one.fixtureLargeCatalogItem({
      from: r.fixtureRelationHostViewAsyncMultipleItem.asyncMultipleItemId,
      to: r.fixtureLargeCatalogItem.id,
    }),
  },
  fixtureRelationHostViewGridMultipleItem: {
    relationHostView: r.one.fixtureRelationHostView({
      from: r.fixtureRelationHostViewGridMultipleItem.relationHostViewId,
      to: r.fixtureRelationHostView.id,
    }),
    gridMultipleItem: r.one.fixtureLargeCatalogItem({
      from: r.fixtureRelationHostViewGridMultipleItem.gridMultipleItemId,
      to: r.fixtureLargeCatalogItem.id,
    }),
  },
  fixtureRelationHostDialog: {
    selectItem: r.one.fixtureSmallCatalogItem({
      from: r.fixtureRelationHostDialog.selectItemId,
      to: r.fixtureSmallCatalogItem.id,
    }),
    searchItem: r.one.fixtureLargeCatalogItem({
      from: r.fixtureRelationHostDialog.searchItemId,
      to: r.fixtureLargeCatalogItem.id,
    }),
    asyncItem: r.one.fixtureLargeCatalogItem({
      from: r.fixtureRelationHostDialog.asyncItemId,
      to: r.fixtureLargeCatalogItem.id,
    }),
    gridItem: r.one.fixtureLargeCatalogItem({
      from: r.fixtureRelationHostDialog.gridItemId,
      to: r.fixtureLargeCatalogItem.id,
    }),
    multipleSelectItems: r.many.fixtureSmallCatalogItem({
      from: r.fixtureRelationHostDialog.id.through(
        r.fixtureRelationHostDialogMultipleSelectItem.relationHostDialogId,
      ),
      to: r.fixtureSmallCatalogItem.id.through(
        r.fixtureRelationHostDialogMultipleSelectItem.multipleSelectItemId,
      ),
    }),
    multipleSearchItems: r.many.fixtureLargeCatalogItem({
      from: r.fixtureRelationHostDialog.id.through(
        r.fixtureRelationHostDialogMultipleSearchItem.relationHostDialogId,
      ),
      to: r.fixtureLargeCatalogItem.id.through(
        r.fixtureRelationHostDialogMultipleSearchItem.multipleSearchItemId,
      ),
    }),
    asyncMultipleItems: r.many.fixtureLargeCatalogItem({
      from: r.fixtureRelationHostDialog.id.through(
        r.fixtureRelationHostDialogAsyncMultipleItem.relationHostDialogId,
      ),
      to: r.fixtureLargeCatalogItem.id.through(
        r.fixtureRelationHostDialogAsyncMultipleItem.asyncMultipleItemId,
      ),
    }),
  },
  fixtureRelationHostDialogMultipleSelectItem: {
    relationHostDialog: r.one.fixtureRelationHostDialog({
      from: r.fixtureRelationHostDialogMultipleSelectItem.relationHostDialogId,
      to: r.fixtureRelationHostDialog.id,
    }),
    multipleSelectItem: r.one.fixtureSmallCatalogItem({
      from: r.fixtureRelationHostDialogMultipleSelectItem.multipleSelectItemId,
      to: r.fixtureSmallCatalogItem.id,
    }),
  },
  fixtureRelationHostDialogMultipleSearchItem: {
    relationHostDialog: r.one.fixtureRelationHostDialog({
      from: r.fixtureRelationHostDialogMultipleSearchItem.relationHostDialogId,
      to: r.fixtureRelationHostDialog.id,
    }),
    multipleSearchItem: r.one.fixtureLargeCatalogItem({
      from: r.fixtureRelationHostDialogMultipleSearchItem.multipleSearchItemId,
      to: r.fixtureLargeCatalogItem.id,
    }),
  },
  fixtureRelationHostDialogAsyncMultipleItem: {
    relationHostDialog: r.one.fixtureRelationHostDialog({
      from: r.fixtureRelationHostDialogAsyncMultipleItem.relationHostDialogId,
      to: r.fixtureRelationHostDialog.id,
    }),
    asyncMultipleItem: r.one.fixtureLargeCatalogItem({
      from: r.fixtureRelationHostDialogAsyncMultipleItem.asyncMultipleItemId,
      to: r.fixtureLargeCatalogItem.id,
    }),
  },
}));
