/**
 * T-201: the tenant dialog must read-lock a managed tenant (managedBy != null). The dialog's
 * own read-only wiring (`[locked]`, notice, no Save) is a declarative template binding on
 * `dialogIsManaged()` — this spec proves the computed derives correctly from the loaded
 * record, the same convention `production-order-position-list.component.spec.ts` uses for this
 * class of component (list + dialog + data-table): the full template is never rendered here
 * (no `detectChanges`) because `usePaginatedDataTable`/`useAggregateShell` need a live GraphQL
 * round trip and a `ResizeObserver` to render their data-table shell, which the existing sibling
 * specs mock at the METHOD/computed level, not via DOM assertions.
 */
import '@angular/compiler';
import { ComponentFixture, TestBed } from '@angular/core/testing';
import { ActivatedRoute } from '@angular/router';
import { TranslocoTestingModule } from '@jsverse/transloco';
import { type IamTenant } from '@src/src/app/aurora.types';
import { Apollo } from 'apollo-angular';
import { vi } from 'vitest';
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
        { provide: ActivatedRoute, useValue: { snapshot: { data: {} } } },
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
