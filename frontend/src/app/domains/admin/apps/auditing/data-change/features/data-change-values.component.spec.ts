import '@angular/compiler';
import { ComponentFixture, TestBed } from '@angular/core/testing';
import { TranslocoTestingModule } from '@jsverse/transloco';
import AuditingDataChangeValuesComponent from './data-change-values.component';

type Values = Record<string, unknown> | null;

describe('AuditingDataChangeValuesComponent', () => {
  let fixture: ComponentFixture<AuditingDataChangeValuesComponent>;

  async function render(oldValue: Values, newValue: Values): Promise<void> {
    fixture.componentRef.setInput('oldValue', oldValue);
    fixture.componentRef.setInput('newValue', newValue);
    fixture.detectChanges();
    await fixture.whenStable();
  }

  const rows = (): HTMLElement[] =>
    Array.from(fixture.nativeElement.querySelectorAll('tbody tr[data-column]'));
  const cell = (column: string, side: 'before' | 'after'): string | undefined =>
    (
      fixture.nativeElement.querySelector(
        `tr[data-column="${column}"] [data-cell="${side}"]`,
      ) as HTMLElement | null
    )?.textContent?.trim();

  beforeEach(async () => {
    await TestBed.configureTestingModule({
      imports: [
        AuditingDataChangeValuesComponent,
        TranslocoTestingModule.forRoot({
          langs: { en: {}, es: {} },
          translocoConfig: { defaultLang: 'en' },
        }),
      ],
    }).compileComponents();

    fixture = TestBed.createComponent(AuditingDataChangeValuesComponent);
  });

  it('shows the column with its value before and after an update', async () => {
    await render({ name: 'A' }, { name: 'B' });

    expect(rows()).toHaveLength(1);
    expect(cell('name', 'before')).toBe('A');
    expect(cell('name', 'after')).toBe('B');
  });

  it('shows one row per column of the union of both sides, in the order they appear', async () => {
    await render({ name: 'A', code: 'X1' }, { name: 'B', isActive: true });

    expect(rows().map((row) => row.dataset['column'])).toEqual(['name', 'code', 'isActive']);
  });

  it('leaves the before side empty for a creation', async () => {
    await render(null, { name: 'B', isActive: true });

    expect(cell('name', 'before')).toBe('');
    expect(cell('name', 'after')).toBe('B');
    expect(cell('isActive', 'after')).toBe('true');
  });

  it('leaves the after side empty for a deletion', async () => {
    await render({ name: 'A' }, null);

    expect(cell('name', 'before')).toBe('A');
    expect(cell('name', 'after')).toBe('');
  });

  it('leaves empty the side that lacks a column the other side has', async () => {
    await render({ name: 'A' }, { name: 'A', code: 'X1' });

    expect(cell('code', 'before')).toBe('');
    expect(cell('code', 'after')).toBe('X1');
  });

  it('shows a masked value as the recorded string and nothing else', async () => {
    await render({ cardNumber: '[masked]' }, { cardNumber: '[masked]' });

    expect(cell('cardNumber', 'before')).toBe('[masked]');
    expect(cell('cardNumber', 'after')).toBe('[masked]');
  });

  it('tells a recorded null from a missing column', async () => {
    await render({ note: null }, { other: 1 });

    expect(cell('note', 'before')).toBe('null');
    expect(cell('note', 'after')).toBe('');
  });

  it('shows an object or array value as JSON', async () => {
    await render({ tags: ['a'] }, { tags: ['a', 'b'] });

    expect(cell('tags', 'before')).toBe('["a"]');
    expect(cell('tags', 'after')).toBe('["a","b"]');
  });

  it('shows an empty state and no rows when neither side has a column', async () => {
    await render(null, null);

    expect(rows()).toHaveLength(0);
    expect(fixture.nativeElement.querySelector('[data-empty]')).not.toBeNull();
  });

  it('follows its inputs when they change', async () => {
    await render({ name: 'A' }, { name: 'B' });
    await render({ name: 'B' }, { name: 'C' });

    expect(cell('name', 'before')).toBe('B');
    expect(cell('name', 'after')).toBe('C');
  });
});
