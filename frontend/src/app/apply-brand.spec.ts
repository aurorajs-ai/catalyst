import { TestBed } from '@angular/core/testing';
import { Title } from '@angular/platform-browser';
import { environment } from 'environments/environment';
import { applyBrand } from './apply-brand';

describe('applyBrand', () => {
  let link: HTMLLinkElement;
  const appearance = environment.appearance!;
  const originalBrand = appearance.brand;

  beforeEach(() => {
    link = document.createElement('link');
    link.rel = 'icon';
    link.setAttribute('href', 'favicon.ico');
    document.head.appendChild(link);
  });

  afterEach(() => {
    link.remove();
    appearance.brand = originalBrand;
  });

  it('sets the document title from brand.name', () => {
    appearance.brand = { name: 'Acme' };
    TestBed.runInInjectionContext(() => applyBrand());
    expect(TestBed.inject(Title).getTitle()).toBe('Acme');
  });

  it('points the existing icon link to brand.favicon when declared', () => {
    appearance.brand = { name: 'Acme', favicon: 'assets/brand/favicon.svg' };
    TestBed.runInInjectionContext(() => applyBrand());
    expect(link.getAttribute('href')).toBe('assets/brand/favicon.svg');
  });

  it('leaves the favicon untouched when brand.favicon is absent', () => {
    appearance.brand = { name: 'Acme' };
    TestBed.runInInjectionContext(() => applyBrand());
    expect(link.getAttribute('href')).toBe('favicon.ico');
  });

  it('does nothing when appearance is absent', () => {
    const title = TestBed.inject(Title);
    title.setTitle('Before');
    const original = environment.appearance;
    environment.appearance = undefined;
    try {
      TestBed.runInInjectionContext(() => applyBrand());
    } finally {
      environment.appearance = original;
    }
    expect(title.getTitle()).toBe('Before');
    expect(link.getAttribute('href')).toBe('favicon.ico');
  });
});
