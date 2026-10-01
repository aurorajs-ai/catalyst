import '@angular/compiler';
import { TestBed } from '@angular/core/testing';
import { PurchaseInvoiceHeaderStateBadge } from './purchase-invoice-header-state-badge.component';

describe('PurchaseInvoiceHeaderStateBadge', () => {
  function setup(inputs: { name: string | null | undefined; color?: string | null }) {
    const fixture = TestBed.createComponent(PurchaseInvoiceHeaderStateBadge);
    fixture.componentRef.setInput('name', inputs.name);
    fixture.componentRef.setInput('color', inputs.color ?? null);
    fixture.detectChanges();
    return fixture.nativeElement as HTMLElement;
  }

  it('renders the state name', () => {
    expect(setup({ name: 'In review', color: '#f59e0b' }).textContent).toContain('In review');
  });

  it('paints the dot with the color the state declares', () => {
    const dot = setup({ name: 'In review', color: '#f59e0b' }).querySelector<HTMLElement>(
      '[data-testid="state-dot"]',
    );

    expect(dot?.style.backgroundColor).toBe('rgb(245, 158, 11)');
  });

  it('paints no inline color when the state has none, so the neutral token applies', () => {
    const dot = setup({ name: 'Held', color: null }).querySelector<HTMLElement>(
      '[data-testid="state-dot"]',
    );

    expect(dot).not.toBeNull();
    expect(dot?.style.backgroundColor).toBe('');
  });

  it('renders nothing when the state is not loaded', () => {
    const element = setup({ name: undefined });

    expect(element.querySelector('[data-testid="state-dot"]')).toBeNull();
    expect(element.textContent?.trim()).toBe('');
  });
});
