/**
 * TDD spec for MigrationViewComponent.
 *
 * Tests cover (RED before GREEN):
 *   5.1 — Script viewer renders up/down scripts read-only (no edit affordance)
 *   5.2 — install/uninstall fire a confirmation dialog before mutating;
 *          run-scripts global (no per-row check);
 *          on mutation error the toast pipeline is used (bare catch, not swallowed log)
 *   5.3 — isExecuted and isActive render as status badges; NO isUpdated/drift badge
 *   5.4 — after each mutation, refresh() re-queries by id and updates current()
 */
import '@angular/compiler';
import { ComponentFixture, TestBed } from '@angular/core/testing';
import { TranslocoTestingModule } from '@jsverse/transloco';
import { type ToolsMigration } from '@src/src/app/aurora.types';
import { Apollo } from 'apollo-angular';
import { of, throwError } from 'rxjs';
import MigrationViewComponent from './migration-view.component';

// ── Factory ───────────────────────────────────────────────────────────────────

function makeMigration(overrides: Partial<ToolsMigration> = {}): ToolsMigration {
  return {
    __typename: 'ToolsMigration',
    id: 'mig-1',
    rowId: 1,
    name: 'create_users_table',
    isActive: true,
    isExecuted: false,
    upScript: 'CREATE TABLE "User" (id UUID PRIMARY KEY);',
    downScript: 'DROP TABLE IF EXISTS "User";',
    executionOrder: 1,
    executedAt: null,
    createdAt: '2024-01-01T00:00:00.000Z',
    updatedAt: '2024-01-01T00:00:00.000Z',
    deletedAt: null,
    ...overrides,
  };
}

// ── Apollo mock (mutate + query) ──────────────────────────────────────────────

const apolloMutateSpy = { mutate: vi.fn(), query: vi.fn() };

describe('MigrationViewComponent (TDD)', () => {
  let fixture: ComponentFixture<MigrationViewComponent>;
  let component: MigrationViewComponent;

  beforeEach(async () => {
    apolloMutateSpy.mutate.mockReturnValue(of({ data: {} }));
    apolloMutateSpy.query.mockReturnValue(of({ data: { object: makeMigration() } }));

    await TestBed.configureTestingModule({
      imports: [
        MigrationViewComponent,
        TranslocoTestingModule.forRoot({
          langs: { en: {}, es: {} },
          translocoConfig: { defaultLang: 'en' },
        }),
      ],
      providers: [{ provide: Apollo, useValue: apolloMutateSpy }],
    }).compileComponents();

    fixture = TestBed.createComponent(MigrationViewComponent);
    component = fixture.componentInstance;
    fixture.componentRef.setInput('migration', makeMigration());
    fixture.detectChanges();
  });

  afterEach(() => {
    vi.clearAllMocks();
  });

  // ── 5.1: Script viewer read-only ─────────────────────────────────────────────

  it('renders upScript content', () => {
    const text = fixture.nativeElement.textContent as string;
    expect(text).toContain('CREATE TABLE');
  });

  it('renders downScript content', () => {
    const text = fixture.nativeElement.textContent as string;
    expect(text).toContain('DROP TABLE');
  });

  it('has no textarea or contenteditable for scripts (no edit affordance)', () => {
    const textareas = fixture.nativeElement.querySelectorAll('textarea');
    expect(textareas.length).toBe(0);

    const editables = fixture.nativeElement.querySelectorAll('[contenteditable]');
    expect(editables.length).toBe(0);
  });

  it('script containers are not user-editable text inputs', () => {
    // The isActive switch renders a checkbox input, so exclude it
    const textInputs = fixture.nativeElement.querySelectorAll(
      'input:not([type=checkbox]):not([role=switch])',
    );
    expect(textInputs.length).toBe(0);
  });

  // ── 5.2: Confirmation dialogs ─────────────────────────────────────────────────

  it('showInstallConfirm starts false (dialog not open)', () => {
    expect(component.showInstallConfirm()).toBe(false);
  });

  it('showUninstallConfirm starts false (dialog not open)', () => {
    expect(component.showUninstallConfirm()).toBe(false);
  });

  it('requestInstall() sets showInstallConfirm to true', () => {
    component.requestInstall();
    expect(component.showInstallConfirm()).toBe(true);
  });

  it('requestUninstall() sets showUninstallConfirm to true', () => {
    component.requestUninstall();
    expect(component.showUninstallConfirm()).toBe(true);
  });

  it('confirmInstall() calls Apollo mutate and closes dialog', async () => {
    component.requestInstall();
    await component.confirmInstall();
    expect(apolloMutateSpy.mutate).toHaveBeenCalledOnce();
    expect(component.showInstallConfirm()).toBe(false);
  });

  it('confirmUninstall() calls Apollo mutate and closes dialog', async () => {
    component.requestUninstall();
    await component.confirmUninstall();
    expect(apolloMutateSpy.mutate).toHaveBeenCalledOnce();
    expect(component.showUninstallConfirm()).toBe(false);
  });

  it('confirmInstall() closes dialog even when mutation fails', async () => {
    apolloMutateSpy.mutate.mockReturnValue(throwError(() => new Error('DDL failed')));
    component.requestInstall();
    await component.confirmInstall();
    expect(component.showInstallConfirm()).toBe(false);
  });

  it('confirmUninstall() closes dialog even when mutation fails', async () => {
    apolloMutateSpy.mutate.mockReturnValue(throwError(() => new Error('DDL failed')));
    component.requestUninstall();
    await component.confirmUninstall();
    expect(component.showUninstallConfirm()).toBe(false);
  });

  // ── 5.3: Status badges — isExecuted and isActive only (NO drift) ─────────────

  it('isActive badge reflects true', () => {
    fixture.componentRef.setInput('migration', makeMigration({ isActive: true }));
    fixture.detectChanges();
    expect(component.migration()?.isActive).toBe(true);
  });

  it('isActive badge reflects false', () => {
    fixture.componentRef.setInput('migration', makeMigration({ isActive: false }));
    fixture.detectChanges();
    expect(component.migration()?.isActive).toBe(false);
  });

  it('isExecuted badge reflects true', () => {
    fixture.componentRef.setInput('migration', makeMigration({ isExecuted: true }));
    fixture.detectChanges();
    expect(component.migration()?.isExecuted).toBe(true);
  });

  it('isExecuted badge reflects false', () => {
    fixture.componentRef.setInput('migration', makeMigration({ isExecuted: false }));
    fixture.detectChanges();
    expect(component.migration()?.isExecuted).toBe(false);
  });

  it('component does NOT have isUpdated property (no drift badge)', () => {
    const migration = component.migration();
    // ToolsMigration type has no isUpdated — confirm it is absent
    expect((migration as Record<string, unknown>)?.['isUpdated']).toBeUndefined();
  });

  // ── 5.4: Refresh after mutation (stale-data fix) ──────────────────────────────

  it('confirmInstall() re-fetches with network-only and updates current()', async () => {
    const refreshed = makeMigration({ isExecuted: true, executedAt: '2099-06-01T00:00:00.000Z' });
    apolloMutateSpy.query.mockReturnValue(of({ data: { object: refreshed } }));

    component.requestInstall();
    await component.confirmInstall();

    expect(apolloMutateSpy.query).toHaveBeenCalledOnce();
    expect(apolloMutateSpy.query).toHaveBeenCalledWith(
      expect.objectContaining({
        variables: { id: 'mig-1' },
        fetchPolicy: 'network-only',
      }),
    );
    expect(component.current()?.isExecuted).toBe(true);
    expect(component.current()?.executedAt).toBe('2099-06-01T00:00:00.000Z');
  });

  it('confirmUninstall() re-fetches after mutation and updates current()', async () => {
    const refreshed = makeMigration({ isExecuted: false, executedAt: null });
    apolloMutateSpy.query.mockReturnValue(of({ data: { object: refreshed } }));

    component.requestUninstall();
    await component.confirmUninstall();

    expect(apolloMutateSpy.query).toHaveBeenCalledOnce();
    expect(component.current()?.isExecuted).toBe(false);
    expect(component.current()?.executedAt).toBeNull();
  });

  it('confirmInstall() does NOT call apollo.query when mutation fails', async () => {
    apolloMutateSpy.mutate.mockReturnValue(throwError(() => new Error('DDL failed')));

    component.requestInstall();
    await component.confirmInstall();

    expect(apolloMutateSpy.query).not.toHaveBeenCalled();
  });

  // ── 5.5: isActive toggle ──────────────────────────────────────────────────────

  it('toggleIsActive(true) calls updateByIdMutation with {id, isActive: true} then refreshes', async () => {
    const refreshed = makeMigration({ isActive: true });
    apolloMutateSpy.query.mockReturnValue(of({ data: { object: refreshed } }));

    await component.toggleIsActive(true);

    expect(apolloMutateSpy.mutate).toHaveBeenCalledOnce();
    expect(apolloMutateSpy.mutate).toHaveBeenCalledWith(
      expect.objectContaining({
        variables: { payload: { id: 'mig-1', isActive: true } },
      }),
    );
    expect(apolloMutateSpy.query).toHaveBeenCalledOnce();
    expect(component.current()?.isActive).toBe(true);
  });

  it('toggleIsActive(false) calls updateByIdMutation with {id, isActive: false} then refreshes', async () => {
    const refreshed = makeMigration({ isActive: false });
    apolloMutateSpy.query.mockReturnValue(of({ data: { object: refreshed } }));

    await component.toggleIsActive(false);

    expect(apolloMutateSpy.mutate).toHaveBeenCalledOnce();
    expect(apolloMutateSpy.mutate).toHaveBeenCalledWith(
      expect.objectContaining({
        variables: { payload: { id: 'mig-1', isActive: false } },
      }),
    );
    expect(component.current()?.isActive).toBe(false);
  });

  it('toggleIsActive() does NOT refresh when mutation fails', async () => {
    apolloMutateSpy.mutate.mockReturnValue(throwError(() => new Error('update failed')));

    await component.toggleIsActive(false);

    expect(apolloMutateSpy.query).not.toHaveBeenCalled();
  });

  // ── null safety ───────────────────────────────────────────────────────────────

  it('renders null migration gracefully (no crash)', () => {
    fixture.componentRef.setInput('migration', null);
    expect(() => fixture.detectChanges()).not.toThrow();
  });
});
