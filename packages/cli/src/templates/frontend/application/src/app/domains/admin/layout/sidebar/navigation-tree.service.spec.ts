/**
 * Tests for `NavigationTreeService` — the translated, permission-filtered navigation tree that the
 * sidebar and the command palette share. They run against the real `navigationData()` because the
 * Angular unit-test builder does not mock the module reliably; the expectations are derived from
 * that data, so they do not depend on which entries exist.
 */
import '@angular/compiler';
import { signal } from '@angular/core';
import { TestBed } from '@angular/core/testing';
import { CurrentAccountService } from '@aurora';
import { TranslocoService } from '@jsverse/transloco';
import { Subject } from 'rxjs';
import { navigationData } from '../../navigation-data';
import { NavigationTreeService } from './navigation-tree.service';
import type { NavItem, NavSubItem } from './types';

type AnyItem = NavItem | NavSubItem;

function walk(items: AnyItem[]): AnyItem[] {
  return items.flatMap((item) => [item, ...walk(item.items ?? [])]);
}

const gated = (items: AnyItem[]) => walk(items).filter((item) => item.permission);

function setup(permissions: string[], permissionsLoaded: boolean) {
  let lang = 'es';
  const translationReady = new Subject<void>();
  const accountPermissions = signal(permissions);
  const accountLoaded = signal(permissionsLoaded);

  TestBed.configureTestingModule({
    providers: [
      {
        provide: TranslocoService,
        useValue: {
          translate: (key: string) => `${lang}:${key}`,
          selectTranslation: () => translationReady.asObservable(),
        },
      },
      {
        provide: CurrentAccountService,
        useValue: { permissions: accountPermissions, permissionsLoaded: accountLoaded },
      },
    ],
  });

  return {
    service: TestBed.inject(NavigationTreeService),
    accountPermissions,
    accountLoaded,
    switchLang(next: string) {
      lang = next;
      translationReady.next();
    },
  };
}

describe('NavigationTreeService', () => {
  const data = navigationData();
  const allPermissions = gated([...data.navMain, ...data.projects]).map((item) => item.permission!);

  it('has permission-gated entries to exercise (precondition)', () => {
    expect(gated(data.navMain).length).toBeGreaterThan(0);
  });

  it('translates every title, children included', () => {
    const { service } = setup(allPermissions, true);

    const items = walk([...service.navMain(), ...service.projects(), ...service.navSecondary()]);

    expect(items.length).toBeGreaterThan(0);
    for (const item of items) {
      expect(item.title).toBe(`es:${item.translation}`);
    }
  });

  it('re-translates when the language changes', () => {
    const { service, switchLang } = setup(allPermissions, true);

    switchLang('en');

    const items = walk([...service.navMain(), ...service.projects(), ...service.navSecondary()]);
    expect(items.length).toBeGreaterThan(0);
    for (const item of items) {
      expect(item.title).toBe(`en:${item.translation}`);
    }
  });

  it('hides permission-gated entries until the permissions load', () => {
    const { service, accountLoaded } = setup(allPermissions, false);

    expect(gated(service.navMain())).toEqual([]);
    expect(gated(service.projects())).toEqual([]);

    accountLoaded.set(true);

    expect(gated(service.navMain()).length).toBe(gated(data.navMain).length);
  });

  it('hides the entries whose permission the session does not hold', () => {
    const { service, accountPermissions } = setup([], true);

    expect(gated(service.navMain())).toEqual([]);

    accountPermissions.set(allPermissions);

    expect(gated(service.navMain()).length).toBeGreaterThan(0);
  });

  it('keeps a gated group only with a permitted child', () => {
    const { service } = setup(allPermissions, true);

    const groups = walk([...service.navMain(), ...service.projects()]).filter(
      (item) => item.permission && item.items,
    );
    expect(groups.length).toBeGreaterThan(0);
    for (const group of groups) {
      expect(group.items!.length).toBeGreaterThan(0);
    }
  });
});
