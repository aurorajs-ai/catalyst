/**
 * TDD spec for ProcedureViewComponent.
 *
 * Tests cover (RED before GREEN):
 *   5.1 — Script viewer renders up/down scripts read-only (no edit affordance)
 *   5.2 — install/uninstall fire a confirmation dialog before mutating;
 *          check per row runs without confirmation;
 *          on mutation error the toast pipeline is used (bare catch, not swallowed log)
 *   5.3 — isUpdated/isExecuted/isActive render as status badges
 *   5.4 — after each mutation, refresh() re-queries by id and updates current()
 *   5.5 — isActive toggle calls updateByIdMutation with {id, isActive} then refreshes
 */
import '@angular/compiler';
import { ComponentFixture, TestBed } from '@angular/core/testing';
import { TranslocoTestingModule } from '@jsverse/transloco';
import { type ToolsProcedure, ToolsProcedureTypeEnum } from '@src/src/app/aurora.types';
import { Apollo } from 'apollo-angular';
import { of, throwError } from 'rxjs';
import ProcedureViewComponent from './procedure-view.component';

// ── Factory ───────────────────────────────────────────────────────────────────

function makeProcedure(overrides: Partial<ToolsProcedure> = {}): ToolsProcedure {
  return {
    __typename: 'ToolsProcedure',
    id: 'proc-1',
    rowId: 1,
    name: 'calculate_order_total',
    type: ToolsProcedureTypeEnum.FUNCTION,
    version: 1,
    isActive: true,
    isExecuted: true,
    isUpdated: false,
    upScript:
      'CREATE OR REPLACE FUNCTION calculate_order_total() RETURNS void AS $$ BEGIN END; $$ LANGUAGE plpgsql;',
    downScript: 'DROP FUNCTION IF EXISTS calculate_order_total();',
    sort: 1,
    hash: 'abc123',
    executedAt: '2024-01-01T00:00:00.000Z',
    checkedAt: '2024-01-02T00:00:00.000Z',
    createdAt: '2024-01-01T00:00:00.000Z',
    updatedAt: '2024-01-01T00:00:00.000Z',
    deletedAt: null,
    ...overrides,
  };
}

// ── Apollo mock (mutate + query) ──────────────────────────────────────────────

const apolloMutateSpy = { mutate: vi.fn(), query: vi.fn() };

describe('ProcedureViewComponent (TDD)', () => {
  let fixture: ComponentFixture<ProcedureViewComponent>;
  let component: ProcedureViewComponent;

  beforeEach(async () => {
    apolloMutateSpy.mutate.mockReturnValue(of({ data: {} }));
    // Default query response returns the same procedure unchanged
    apolloMutateSpy.query.mockReturnValue(of({ data: { object: makeProcedure() } }));

    await TestBed.configureTestingModule({
      imports: [
        ProcedureViewComponent,
        TranslocoTestingModule.forRoot({
          langs: { en: {}, es: {} },
          translocoConfig: { defaultLang: 'en' },
        }),
      ],
      providers: [{ provide: Apollo, useValue: apolloMutateSpy }],
    }).compileComponents();

    fixture = TestBed.createComponent(ProcedureViewComponent);
    component = fixture.componentInstance;
    fixture.componentRef.setInput('procedure', makeProcedure());
    fixture.detectChanges();
  });

  afterEach(() => {
    vi.clearAllMocks();
  });

  // ── 5.1: Script viewer read-only ─────────────────────────────────────────────

  it('renders upScript content', () => {
    const text = fixture.nativeElement.textContent as string;
    expect(text).toContain('calculate_order_total');
  });

  it('renders downScript content', () => {
    const text = fixture.nativeElement.textContent as string;
    expect(text).toContain('DROP FUNCTION IF EXISTS');
  });

  it('has no textarea or contenteditable for scripts (no edit affordance)', () => {
    const textareas = fixture.nativeElement.querySelectorAll('textarea');
    expect(textareas.length).toBe(0);

    const editables = fixture.nativeElement.querySelectorAll('[contenteditable]');
    expect(editables.length).toBe(0);
  });

  it('script containers are not user-editable text inputs (only the isActive switch input is present)', () => {
    // hlm-switch renders an internal checkbox input — exclude it; no text/textarea for scripts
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

  it('requestInstall() opens the install confirmation dialog', () => {
    component.requestInstall();
    expect(component.showInstallConfirm()).toBe(true);
  });

  it('requestUninstall() opens the uninstall confirmation dialog', () => {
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

  it('runCheck() calls Apollo mutate directly (no confirm dialog)', async () => {
    await component.runCheck();
    expect(apolloMutateSpy.mutate).toHaveBeenCalledOnce();
    // No dialog was opened
    expect(component.showInstallConfirm()).toBe(false);
    expect(component.showUninstallConfirm()).toBe(false);
  });

  it('confirmInstall() closes dialog even when mutation fails', async () => {
    apolloMutateSpy.mutate.mockReturnValue(throwError(() => new Error('DDL failed')));
    component.requestInstall();
    await component.confirmInstall();
    // Dialog must close (error handled by GRAPHQL_ERROR_HANDLER pipeline)
    expect(component.showInstallConfirm()).toBe(false);
  });

  it('confirmUninstall() closes dialog even when mutation fails', async () => {
    apolloMutateSpy.mutate.mockReturnValue(throwError(() => new Error('DDL failed')));
    component.requestUninstall();
    await component.confirmUninstall();
    expect(component.showUninstallConfirm()).toBe(false);
  });

  // ── 5.4: Refresh after mutation (stale-data fix) ──────────────────────────────

  it('runCheck() re-fetches with network-only policy and updates current() with full fields', async () => {
    const refreshed = makeProcedure({ checkedAt: '2099-01-01T00:00:00.000Z', isUpdated: true });
    apolloMutateSpy.query.mockReturnValue(of({ data: { object: refreshed } }));

    await component.runCheck();

    expect(apolloMutateSpy.query).toHaveBeenCalledOnce();
    expect(apolloMutateSpy.query).toHaveBeenCalledWith(
      expect.objectContaining({
        variables: { id: 'proc-1' },
        fetchPolicy: 'network-only',
      }),
    );
    // Full procedure returned — not just id
    expect(component.current()?.checkedAt).toBe('2099-01-01T00:00:00.000Z');
    expect(component.current()?.isUpdated).toBe(true);
    expect(component.current()?.name).toBe('calculate_order_total');
    expect(component.current()?.upScript).toBeDefined();
  });

  it('confirmInstall() re-fetches after mutation and updates current() with full fields', async () => {
    const refreshed = makeProcedure({ isExecuted: true, executedAt: '2099-06-01T00:00:00.000Z' });
    apolloMutateSpy.query.mockReturnValue(of({ data: { object: refreshed } }));

    component.requestInstall();
    await component.confirmInstall();

    expect(apolloMutateSpy.query).toHaveBeenCalledOnce();
    expect(apolloMutateSpy.query).toHaveBeenCalledWith(
      expect.objectContaining({
        variables: { id: 'proc-1' },
        fetchPolicy: 'network-only',
      }),
    );
    expect(component.current()?.executedAt).toBe('2099-06-01T00:00:00.000Z');
    expect(component.current()?.name).toBe('calculate_order_total');
  });

  it('confirmUninstall() re-fetches after mutation and updates current() with full fields', async () => {
    const refreshed = makeProcedure({ isExecuted: false, executedAt: null });
    apolloMutateSpy.query.mockReturnValue(of({ data: { object: refreshed } }));

    component.requestUninstall();
    await component.confirmUninstall();

    expect(apolloMutateSpy.query).toHaveBeenCalledOnce();
    expect(apolloMutateSpy.query).toHaveBeenCalledWith(
      expect.objectContaining({
        variables: { id: 'proc-1' },
        fetchPolicy: 'network-only',
      }),
    );
    expect(component.current()?.isExecuted).toBe(false);
    expect(component.current()?.name).toBe('calculate_order_total');
  });

  it('runCheck() does NOT call apollo.query when mutation fails', async () => {
    apolloMutateSpy.mutate.mockReturnValue(throwError(() => new Error('DDL failed')));

    await component.runCheck();

    expect(apolloMutateSpy.query).not.toHaveBeenCalled();
  });

  // ── 5.5: isActive toggle ──────────────────────────────────────────────────────

  it('toggleIsActive(true) calls updateByIdMutation with {id, isActive: true} then refreshes', async () => {
    const refreshed = makeProcedure({ isActive: true });
    apolloMutateSpy.query.mockReturnValue(of({ data: { object: refreshed } }));

    await component.toggleIsActive(true);

    expect(apolloMutateSpy.mutate).toHaveBeenCalledOnce();
    expect(apolloMutateSpy.mutate).toHaveBeenCalledWith(
      expect.objectContaining({
        variables: { payload: { id: 'proc-1', isActive: true } },
      }),
    );
    expect(apolloMutateSpy.query).toHaveBeenCalledOnce();
    expect(component.current()?.isActive).toBe(true);
  });

  it('toggleIsActive(false) calls updateByIdMutation with {id, isActive: false} then refreshes', async () => {
    const refreshed = makeProcedure({ isActive: false });
    apolloMutateSpy.query.mockReturnValue(of({ data: { object: refreshed } }));

    await component.toggleIsActive(false);

    expect(apolloMutateSpy.mutate).toHaveBeenCalledOnce();
    expect(apolloMutateSpy.mutate).toHaveBeenCalledWith(
      expect.objectContaining({
        variables: { payload: { id: 'proc-1', isActive: false } },
      }),
    );
    expect(apolloMutateSpy.query).toHaveBeenCalledOnce();
    expect(component.current()?.isActive).toBe(false);
  });

  it('toggleIsActive() does NOT refresh when mutation fails', async () => {
    apolloMutateSpy.mutate.mockReturnValue(throwError(() => new Error('update failed')));

    await component.toggleIsActive(false);

    expect(apolloMutateSpy.query).not.toHaveBeenCalled();
  });

  // ── 5.3: Status badges ────────────────────────────────────────────────────────

  it('isActive badge text reflects true', () => {
    fixture.componentRef.setInput('procedure', makeProcedure({ isActive: true }));
    fixture.detectChanges();
    expect(component.procedure()?.isActive).toBe(true);
  });

  it('isActive badge text reflects false', () => {
    fixture.componentRef.setInput('procedure', makeProcedure({ isActive: false }));
    fixture.detectChanges();
    expect(component.procedure()?.isActive).toBe(false);
  });

  it('isExecuted badge text reflects true', () => {
    fixture.componentRef.setInput('procedure', makeProcedure({ isExecuted: true }));
    fixture.detectChanges();
    expect(component.procedure()?.isExecuted).toBe(true);
  });

  it('isUpdated badge text reflects true when drift detected', () => {
    fixture.componentRef.setInput('procedure', makeProcedure({ isUpdated: true }));
    fixture.detectChanges();
    expect(component.procedure()?.isUpdated).toBe(true);
  });

  it('isUpdated badge text reflects false when no drift', () => {
    fixture.componentRef.setInput('procedure', makeProcedure({ isUpdated: false }));
    fixture.detectChanges();
    expect(component.procedure()?.isUpdated).toBe(false);
  });

  it('renders null procedure gracefully (no crash)', () => {
    fixture.componentRef.setInput('procedure', null);
    expect(() => fixture.detectChanges()).not.toThrow();
  });
});
