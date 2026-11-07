import '@angular/compiler';
import { signal } from '@angular/core';
import { TestBed } from '@angular/core/testing';
import { CurrentAccountService } from '@aurora';
import { TranslocoService } from '@jsverse/transloco';
import { of } from 'rxjs';
import { navigationData } from '../../navigation-data';
import { NavigationTreeService } from './navigation-tree.service';
import { SidebarCommandPaletteNavigation } from './sidebar-command-palette-navigation';
import type { NavItem, NavSubItem } from './types';

const navMain: NavItem[] = [
  {
    title: 'Tools',
    translation: 'navigation.Tools',
    url: '/tools',
    icon: 'lucideWrench',
    items: [
      { title: 'Key-value', translation: 'navigation.KeyValue', url: '/tools/key-value' },
      {
        title: 'Reports',
        translation: 'navigation.Reports',
        url: '/tools/reports',
        items: [{ title: 'Sales', translation: 'navigation.Sales', url: '/tools/reports/sales' }],
      },
    ],
  },
  { title: 'Health', translation: 'navigation.Health', url: '/health', icon: 'lucideHeart' },
];
const projects: NavItem[] = [
  {
    title: 'Dashboard',
    translation: 'navigation.Dashboard',
    url: '/dashboard',
    icon: 'lucideHome',
  },
];
const navSecondary: NavItem[] = [
  { title: 'Support', translation: 'navigation.Support', url: '/support', icon: 'lucideLifeBuoy' },
];

describe('SidebarCommandPaletteNavigation', () => {
  function create() {
    TestBed.configureTestingModule({
      providers: [
        SidebarCommandPaletteNavigation,
        {
          provide: NavigationTreeService,
          useValue: {
            navMain: signal(navMain),
            projects: signal(projects),
            navSecondary: signal(navSecondary),
          },
        },
      ],
    });
    return TestBed.inject(SidebarCommandPaletteNavigation);
  }

  // The tree (and the navigation data behind it) loads through a dynamic import, so the entries
  // appear a tick after creation.
  async function created() {
    const navigation = create();
    await vi.waitFor(() => expect(navigation.entries().length).toBeGreaterThan(0));
    return navigation;
  }

  it('lists no entry until the lazy tree has loaded', () => {
    expect(create().entries()).toEqual([]);
  });

  it('flattens projects and navMain into leaf entries', async () => {
    const entries = (await created()).entries();

    expect(entries.map((entry) => entry.url)).toEqual([
      '/dashboard',
      '/tools/key-value',
      '/tools/reports/sales',
      '/health',
    ]);
  });

  it('carries the titles of the groups above each entry as context', async () => {
    const byUrl = Object.fromEntries(
      (await created()).entries().map((entry) => [entry.url, entry]),
    );

    expect(byUrl['/dashboard'].context).toEqual([]);
    expect(byUrl['/tools/key-value'].context).toEqual(['Tools']);
    expect(byUrl['/tools/reports/sales'].context).toEqual(['Tools', 'Reports']);
    expect(byUrl['/health']).toEqual({
      title: 'Health',
      context: [],
      url: '/health',
      icon: 'lucideHeart',
    });
  });

  it('lists a group with children only through its children', async () => {
    const urls = (await created()).entries().map((entry) => entry.url);

    expect(urls).not.toContain('/tools');
    expect(urls).not.toContain('/tools/reports');
  });

  it('does not list navSecondary', async () => {
    expect((await created()).entries().map((entry) => entry.url)).not.toContain('/support');
  });
});

const leafCount = (items: NavSubItem[]): number =>
  items.reduce((sum, item) => sum + (item.items?.length ? leafCount(item.items) : 1), 0);

describe('SidebarCommandPaletteNavigation with the real tree', () => {
  it('lists no entry that the permission filter removed', async () => {
    // Grant one group's permissions only: its entries survive, the rest are filtered out.
    const group = navigationData().navMain.find(
      (item) => item.permission && item.items?.some((child) => child.permission),
    )!;
    const granted = [group.permission!, ...group.items!.flatMap((child) => child.permission ?? [])];
    const totalLeaves = leafCount(navigationData().projects) + leafCount(navigationData().navMain);
    TestBed.configureTestingModule({
      providers: [
        SidebarCommandPaletteNavigation,
        {
          provide: TranslocoService,
          useValue: { translate: (key: string) => key, selectTranslation: () => of({}) },
        },
        {
          provide: CurrentAccountService,
          useValue: { permissions: signal<string[]>(granted), permissionsLoaded: signal(true) },
        },
      ],
    });

    const tree = TestBed.inject(NavigationTreeService);
    const navigation = TestBed.inject(SidebarCommandPaletteNavigation);
    await vi.waitFor(() => expect(navigation.entries().length).toBeGreaterThan(0));
    const entries = navigation.entries();
    const leafUrls = (items: NavSubItem[]): string[] =>
      items.flatMap((item) => (item.items?.length ? leafUrls(item.items) : [item.url]));
    const visibleUrls = new Set(leafUrls([...tree.projects(), ...tree.navMain()]));

    expect(entries.length).toBeGreaterThan(0);
    expect(entries.length).toBeLessThan(totalLeaves);
    expect(new Set(entries.map((entry) => entry.url))).toEqual(visibleUrls);
  });
});
