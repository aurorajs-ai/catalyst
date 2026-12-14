/**
 * @aurora-catalyst-generated
 * @source blueprint/fixture
 */
import type { NavItem } from '../../layout/sidebar/types';

export const fixtureNavigation: NavItem[] = [
  {
    title: 'Fixture',
    translation: 'navigation.Fixture',
    url: '/fixture',
    icon: 'lucidePuzzle',
    permission: 'fixture.access',
    items: [
      {
        title: 'CustomFieldParents',
        translation: 'navigation.CustomFieldParents',
        url: '/fixture/custom-field-parent',
        icon: 'lucidePuzzle',
        permission: 'fixture.customFieldParent.access',
      },
      {
        title: 'CustomFieldChildren',
        translation: 'navigation.CustomFieldChildren',
        url: '/fixture/custom-field-child',
        icon: 'lucidePackage',
        permission: 'fixture.customFieldChild.access',
      },
      {
        title: 'StatefulItems',
        translation: 'navigation.StatefulItems',
        url: '/fixture/stateful-item',
        icon: 'lucideWorkflow',
        permission: 'fixture.statefulItem.access',
      },
      {
        title: 'SmallCatalogItems',
        translation: 'navigation.SmallCatalogItems',
        url: '/fixture/small-catalog-item',
        icon: 'lucideList',
        permission: 'fixture.smallCatalogItem.access',
      },
      {
        title: 'LargeCatalogItems',
        translation: 'navigation.LargeCatalogItems',
        url: '/fixture/large-catalog-item',
        icon: 'lucideLibrary',
        permission: 'fixture.largeCatalogItem.access',
      },
      {
        title: 'RelationHostViews',
        translation: 'navigation.RelationHostViews',
        url: '/fixture/relation-host-view',
        icon: 'lucideLink',
        permission: 'fixture.relationHostView.access',
      },
      {
        title: 'RelationHostDialogs',
        translation: 'navigation.RelationHostDialogs',
        url: '/fixture/relation-host-dialog',
        icon: 'lucideLink',
        permission: 'fixture.relationHostDialog.access',
      },
    ],
  },
];
