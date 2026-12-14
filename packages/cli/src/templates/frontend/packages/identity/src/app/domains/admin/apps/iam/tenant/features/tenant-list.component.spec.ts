/**
 * T-201: the tenant dialog must read-lock a managed tenant (managedBy != null). The first
 * describe proves `dialogIsManaged()` derives from the loaded record; the second renders the
 * real edit dialog (read from the CDK overlay container, because Spartan's dialog portals its
 * content to `document.body`) and asserts the template wiring on it.
 */
import { OverlayContainer } from '@angular/cdk/overlay';
import '@angular/compiler';
import { signal } from '@angular/core';
import { ComponentFixture, TestBed } from '@angular/core/testing';
import { ActivatedRoute, convertToParamMap } from '@angular/router';
import { CurrentAccountService } from '@aurora';
import {
  DataTableLayoutStore,
  DataTableViewsStore,
  NoDataTableViewsStore,
  SessionStorageDataTableLayoutStore,
} from '@aurora/components';
import { TranslocoTestingModule } from '@jsverse/transloco';
import { type IamTenant } from '@src/src/app/aurora.types';
import { Apollo } from 'apollo-angular';
import { of } from 'rxjs';
import { vi } from 'vitest';
import { TenantFormComponent } from './tenant-form.component';
import TenantListComponent from './tenant-list.component';

describe('TenantListComponent — managed record lock (T-201)', () => {
  let fixture: ComponentFixture<TenantListComponent>;
  let component: TenantListComponent;

  beforeEach(() => {
    TestBed.configureTestingModule({
      imports: [
        TenantListComponent,
        TranslocoTestingModule.forRoot({
          langs: { en: {}, es: {} },
          translocoConfig: { defaultLang: 'en' },
        }),
      ],
      providers: [
        { provide: DataTableLayoutStore, useClass: SessionStorageDataTableLayoutStore },
        { provide: DataTableViewsStore, useClass: NoDataTableViewsStore },
        {
          // the views manager reads the session account to gate sharing and editing
          provide: CurrentAccountService,
          useValue: { tenants: signal([]), accountId: signal(null), hasPermission: () => false },
        },
        {
          provide: ActivatedRoute,
          useValue: {
            snapshot: { data: {}, queryParamMap: convertToParamMap({}) },
            queryParamMap: of(convertToParamMap({})),
          },
        },
        { provide: Apollo, useValue: { query: vi.fn(), mutate: vi.fn() } },
      ],
    });
    fixture = TestBed.createComponent(TenantListComponent);
    component = fixture.componentInstance;
  });

  it('is false when no tenant is loaded into the dialog', () => {
    expect(component.dialogIsManaged()).toBe(false);
  });

  it('is true once the dialog loads a tenant with a non-null managedBy', () => {
    component.dialogInitial.set({ id: 't1', managedBy: 'business-partner-portal' } as IamTenant);
    expect(component.dialogIsManaged()).toBe(true);
  });

  it('is false for an IAM-managed tenant (managedBy = null)', () => {
    component.dialogInitial.set({ id: 't1', managedBy: null } as IamTenant);
    expect(component.dialogIsManaged()).toBe(false);
  });
});

/**
 * T-201 follow-up: the computed above is not enough proof — the template still has to WIRE
 * `dialogIsManaged()` to the title, the notice, `au-tenant-form`'s `[locked]`, the Back/Cancel
 * label and the `@if` around the submit button. This renders the REAL dialog content (no
 * `overrideComponent` on `TenantListComponent` itself) through Angular CDK's overlay: Spartan's
 * `hlm-dialog` attaches `*hlmDialogPortal` content to a `cdk-overlay-container` appended to
 * `document.body`, outside `fixture.debugElement`'s own subtree — so assertions read
 * `OverlayContainer.getContainerElement()`, the standard CDK testing utility for this, instead of
 * `fixture.debugElement.query(...)`. `TenantFormComponent`'s own template is stubbed (same
 * shallow-render convention as `account-detail.component.spec.ts`) to a one-line interpolation of
 * `locked()` — this stays a test of the PARENT's `[locked]` binding, not a re-test of
 * `tenant-form.component.spec.ts`, and avoids that form's own heavy Signal Forms machinery.
 * `au-data-table` still renders unconditionally alongside the dialog and needs a `ResizeObserver`
 * (JSDOM has none) — stubbed the same way `report-viewer.component.spec.ts` does for the same
 * reason.
 */
describe('TenantListComponent — edit dialog template wiring (T-201)', () => {
  let fixture: ComponentFixture<TenantListComponent>;
  let component: TenantListComponent;
  let overlayContainerElement: HTMLElement;

  beforeAll(() => {
    if (typeof globalThis.ResizeObserver === 'undefined') {
      (globalThis as { ResizeObserver?: unknown }).ResizeObserver = class {
        observe(): void {}
        unobserve(): void {}
        disconnect(): void {}
      };
    }
  });

  beforeEach(() => {
    TestBed.overrideComponent(TenantFormComponent, {
      set: { template: '<span data-testid="stub-form">{{ locked() }}</span>' },
    });
    TestBed.configureTestingModule({
      imports: [
        TenantListComponent,
        TranslocoTestingModule.forRoot({
          langs: { en: {}, es: {} },
          translocoConfig: { defaultLang: 'en' },
        }),
      ],
      providers: [
        { provide: DataTableLayoutStore, useClass: SessionStorageDataTableLayoutStore },
        { provide: DataTableViewsStore, useClass: NoDataTableViewsStore },
        {
          // the views manager reads the session account to gate sharing and editing
          provide: CurrentAccountService,
          useValue: { tenants: signal([]), accountId: signal(null), hasPermission: () => false },
        },
        {
          provide: ActivatedRoute,
          useValue: {
            snapshot: { data: {}, queryParamMap: convertToParamMap({}) },
            queryParamMap: of(convertToParamMap({})),
          },
        },
        { provide: Apollo, useValue: { query: vi.fn(), mutate: vi.fn() } },
      ],
    });
    fixture = TestBed.createComponent(TenantListComponent);
    component = fixture.componentInstance;
    overlayContainerElement = TestBed.inject(OverlayContainer).getContainerElement();
  });

  function openDialog(tenant: IamTenant): void {
    component.dialogInitial.set(tenant);
    component.dialogMode.set('edit');
    component.dialogOpen.set(true);
    fixture.detectChanges();
  }

  it('renders the read-only wiring for a managed tenant', () => {
    openDialog({ id: 't1', name: 'Acme', managedBy: 'business-partner-portal' } as IamTenant);

    const title = overlayContainerElement.querySelector('[hlmDialogTitle]');
    const notice = overlayContainerElement.querySelector('[hlmAlert]');
    const stubForm = overlayContainerElement.querySelector('[data-testid="stub-form"]');
    const submitButton = overlayContainerElement.querySelector('button[type="submit"]');
    const cancelButton = overlayContainerElement.querySelector('button[type="button"]');

    expect(title?.textContent).toContain('View');
    expect(title?.textContent).not.toContain('Edit');
    expect(notice).not.toBeNull();
    expect(stubForm?.textContent).toContain('true');
    expect(submitButton).toBeNull();
    expect(cancelButton?.textContent).toContain('Back');
    expect(cancelButton?.textContent).not.toContain('Cancel');
  });

  it('renders the editable wiring for an unmanaged tenant', () => {
    openDialog({ id: 't1', name: 'Acme', managedBy: null } as IamTenant);

    const title = overlayContainerElement.querySelector('[hlmDialogTitle]');
    const notice = overlayContainerElement.querySelector('[hlmAlert]');
    const stubForm = overlayContainerElement.querySelector('[data-testid="stub-form"]');
    const submitButton = overlayContainerElement.querySelector('button[type="submit"]');
    const cancelButton = overlayContainerElement.querySelector('button[type="button"]');

    expect(title?.textContent).toContain('Edit');
    expect(title?.textContent).not.toContain('View');
    expect(notice).toBeNull();
    expect(stubForm?.textContent).toContain('false');
    expect(submitButton).not.toBeNull();
    expect(cancelButton?.textContent).toContain('Cancel');
    expect(cancelButton?.textContent).not.toContain('Back');
  });
});
