import '@angular/compiler';
import { TestBed } from '@angular/core/testing';
import { TranslocoTestingModule } from '@jsverse/transloco';
import { StatusBadge } from './status-badge.component';
import { resolveStatusColor, type StatusColorMap } from './status-badge.types';

const COLORS: StatusColorMap = {
  PENDING: 'gray',
  IN_PROGRESS: 'purple',
  CANCELLED: 'red',
};

describe('resolveStatusColor', () => {
  it('returns the color mapped to the status', () => {
    expect(resolveStatusColor(COLORS, 'IN_PROGRESS')).toBe('purple');
  });

  it('falls back to gray for a status the map does not cover', () => {
    expect(resolveStatusColor(COLORS, 'SOMETHING_UNEXPECTED')).toBe('gray');
  });

  it('falls back to gray for a null status', () => {
    expect(resolveStatusColor(COLORS, null)).toBe('gray');
  });
});

describe('StatusBadge', () => {
  const prefix = 'production-planning.production-order-header.Status';

  function setup(inputs: { status: string | null; colors?: StatusColorMap; prefix?: string }) {
    TestBed.configureTestingModule({
      imports: [
        TranslocoTestingModule.forRoot({
          langs: {
            'production-planning/es': {
              'production-order-header': { Status: { IN_PROGRESS: 'En curso' } },
            },
          },
          translocoConfig: {
            defaultLang: 'es',
            availableLangs: ['es'],
            scopes: { keepCasing: true },
          },
          preloadLangs: true,
        }),
      ],
    });

    const fixture = TestBed.createComponent(StatusBadge);
    fixture.componentRef.setInput('status', inputs.status);
    fixture.componentRef.setInput('colors', inputs.colors ?? COLORS);
    fixture.componentRef.setInput('prefix', inputs.prefix ?? prefix);
    fixture.detectChanges();

    return fixture;
  }

  it('renders the translated label for the status', () => {
    const fixture = setup({ status: 'IN_PROGRESS' });

    expect(fixture.nativeElement.textContent.trim()).toBe('En curso');
  });

  it('falls back to the raw value when the translation key is missing', () => {
    const fixture = setup({ status: 'CANCELLED' });

    expect(fixture.nativeElement.textContent.trim()).toBe('CANCELLED');
  });

  it('paints the badge with the color mapped to the status', () => {
    const fixture = setup({ status: 'IN_PROGRESS' });
    const badge: HTMLElement = fixture.nativeElement.querySelector('[data-slot="badge"]');

    // The assertion targets the rendered element, not the computed signal: `hlmBadge` merges its
    // own variant classes into the same attribute, so only the DOM proves the color survived.
    expect(badge.className).toContain('bg-purple-100');
    expect(badge.className).toContain('text-purple-700');
  });

  it('paints an unmapped status gray instead of leaving it unstyled', () => {
    const fixture = setup({ status: 'SOMETHING_UNEXPECTED' });
    const badge: HTMLElement = fixture.nativeElement.querySelector('[data-slot="badge"]');

    expect(badge.className).toContain('bg-gray-100');
  });

  it('renders the empty marker instead of a badge when there is no status', () => {
    const fixture = setup({ status: null });

    expect(fixture.nativeElement.querySelector('[data-slot="badge"]')).toBeNull();
    expect(fixture.nativeElement.textContent.trim()).toBe('—');
  });
});
