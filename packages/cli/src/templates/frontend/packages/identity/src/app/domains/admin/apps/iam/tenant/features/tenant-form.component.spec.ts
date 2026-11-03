/**
 * T-201: a managed tenant (managedBy != null) is opened read-only. Every rendered control
 * must be disabled when `locked` is true; `locked = false` (default) leaves today's behavior.
 *
 * Renders the template (not just the schema) because `hlm-select`/`au-search-select`/
 * `hlm-switch` are non-native controls: Signal Forms only forwards `disabled()` to the DOM
 * through `host.setInputOnDirectives`, which requires the host element's directive to declare
 * a `disabled` input under that exact name — a schema-only assertion would stay green even if
 * that forwarding broke (see `account-form.component.spec.ts` for the same reasoning).
 */
import '@angular/compiler';
import { ComponentFixture, TestBed } from '@angular/core/testing';
import { By } from '@angular/platform-browser';
import { SearchSelect } from '@aurora';
import { TranslocoTestingModule } from '@jsverse/transloco';
import { type IamTenant } from '@src/src/app/aurora.types';
import { TenantFormComponent } from './tenant-form.component';

describe('TenantFormComponent — managed record lock (locked input, T-201)', () => {
  let fixture: ComponentFixture<TenantFormComponent>;

  async function renderLocked(locked: boolean): Promise<void> {
    TestBed.configureTestingModule({
      imports: [
        TenantFormComponent,
        TranslocoTestingModule.forRoot({
          langs: { en: {}, es: {} },
          translocoConfig: { defaultLang: 'en' },
        }),
      ],
    });
    fixture = TestBed.createComponent(TenantFormComponent);
    fixture.componentRef.setInput('mode', 'edit');
    fixture.componentRef.setInput('initial', {
      id: 'tenant-locked',
      parentId: null,
      name: 'Acme',
      code: 'ACME',
      isActive: true,
    } as unknown as IamTenant);
    fixture.componentRef.setInput('parentOptions', [
      { id: 'tenant-2', name: 'Other Tenant' } as IamTenant,
    ]);
    fixture.componentRef.setInput('locked', locked);
    fixture.detectChanges();
    await fixture.whenStable();
  }

  function nativeControl(id: string): (HTMLInputElement | HTMLButtonElement) | null {
    return (fixture.nativeElement as HTMLElement).querySelector(`#${id}`);
  }

  function switchButtons(): HTMLButtonElement[] {
    return Array.from(
      (fixture.nativeElement as HTMLElement).querySelectorAll('button[role="switch"]'),
    );
  }

  function searchSelectInstance(): SearchSelect | null {
    const debugEl = fixture.debugElement.query(By.directive(SearchSelect));
    return (debugEl?.componentInstance as SearchSelect) ?? null;
  }

  it('disables every rendered control when locked = true', async () => {
    await renderLocked(true);

    expect(searchSelectInstance()?.disabled()).toBe(true);
    expect((nativeControl('name') as HTMLInputElement)?.disabled).toBe(true);
    expect((nativeControl('code') as HTMLInputElement)?.disabled).toBe(true);

    const switches = switchButtons();
    expect(switches.length).toBeGreaterThan(0);
    switches.forEach((btn) => expect(btn.disabled).toBe(true));
  });

  it('locked = false leaves fields enabled (today behavior)', async () => {
    await renderLocked(false);

    expect(searchSelectInstance()?.disabled()).toBe(false);
    expect((nativeControl('name') as HTMLInputElement)?.disabled).toBe(false);
    expect((nativeControl('code') as HTMLInputElement)?.disabled).toBe(false);
    switchButtons().forEach((btn) => expect(btn.disabled).toBe(false));
  });
});
