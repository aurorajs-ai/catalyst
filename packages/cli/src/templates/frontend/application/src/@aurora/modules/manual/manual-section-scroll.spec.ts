import '@angular/compiler';
import { Component, ElementRef, inject, signal } from '@angular/core';
import { TestBed } from '@angular/core/testing';
import { vi } from 'vitest';
import { injectSectionScroll } from './manual-section-scroll';

@Component({
  template: `
    @if (renderedChapterId()) {
      <section [id]="renderedChapterId() + '--target'">section</section>
    }
  `,
})
class Host {
  static topWithoutSection = false;
  readonly topWithoutSection = Host.topWithoutSection;
  readonly renderedChapterId = signal<string | null>(null);
  private readonly el = inject<ElementRef<HTMLElement>>(ElementRef);
  readonly scroll = injectSectionScroll(
    () => this.renderedChapterId(),
    () => this.el.nativeElement,
    { topWithoutSection: this.topWithoutSection },
  );
}

function setup(topWithoutSection = false) {
  Host.topWithoutSection = topWithoutSection;
  const scrollIntoView = vi.fn();
  Element.prototype.scrollIntoView = scrollIntoView;
  const fixture = TestBed.createComponent(Host);
  fixture.detectChanges();
  return { fixture, host: fixture.componentInstance, scrollIntoView };
}

describe('injectSectionScroll', () => {
  const original = Element.prototype.scrollIntoView;

  afterEach(() => {
    Element.prototype.scrollIntoView = original;
    document.getElementById('outside-root')?.remove();
    TestBed.resetTestingModule();
  });

  it('scrolls to the section once the chapter of the target is the rendered one', async () => {
    const { fixture, host, scrollIntoView } = setup();
    host.renderedChapterId.set('iam.users');
    fixture.detectChanges();

    host.scroll.scrollTo({ chapterId: 'iam.users', sectionId: 'iam.users--target' });
    fixture.detectChanges();
    await fixture.whenStable();

    expect(scrollIntoView).toHaveBeenCalledTimes(1);
    expect(scrollIntoView.mock.contexts[0]).toBe(document.getElementById('iam.users--target'));
  });

  it('waits while another chapter is rendered and scrolls when the target one arrives', async () => {
    const { fixture, host, scrollIntoView } = setup();
    host.renderedChapterId.set('iam.roles');
    fixture.detectChanges();

    host.scroll.scrollTo({ chapterId: 'iam.users', sectionId: 'iam.users--target' });
    fixture.detectChanges();
    await fixture.whenStable();
    expect(scrollIntoView).not.toHaveBeenCalled();

    host.renderedChapterId.set('iam.users');
    fixture.detectChanges();
    await fixture.whenStable();

    expect(scrollIntoView).toHaveBeenCalledTimes(1);
    expect(scrollIntoView.mock.contexts[0]).toBe(document.getElementById('iam.users--target'));
  });

  it('clears the pending target after scrolling, so a later render does not scroll again', async () => {
    const { fixture, host, scrollIntoView } = setup();
    host.renderedChapterId.set('iam.users');
    fixture.detectChanges();
    host.scroll.scrollTo({ chapterId: 'iam.users', sectionId: 'iam.users--target' });
    fixture.detectChanges();
    await fixture.whenStable();
    expect(host.scroll.pending()).toBeNull();

    host.renderedChapterId.set('iam.roles');
    fixture.detectChanges();
    host.renderedChapterId.set('iam.users');
    fixture.detectChanges();
    await fixture.whenStable();

    expect(scrollIntoView).toHaveBeenCalledTimes(1);
  });

  it('a location without a section scrolls nothing and drops a previous pending target', async () => {
    const { fixture, host, scrollIntoView } = setup();
    host.renderedChapterId.set('iam.roles');
    fixture.detectChanges();
    host.scroll.scrollTo({ chapterId: 'iam.users', sectionId: 'iam.users--target' });

    host.scroll.scrollTo({ chapterId: 'iam.users', sectionId: null });
    host.renderedChapterId.set('iam.users');
    fixture.detectChanges();
    await fixture.whenStable();

    expect(host.scroll.pending()).toBeNull();
    expect(scrollIntoView).not.toHaveBeenCalled();
  });

  it('looks the section up inside the root of its host, not in the first element of the document with that id', async () => {
    const outside = document.createElement('section');
    outside.id = 'iam.users--target';
    const decoy = document.createElement('div');
    decoy.id = 'outside-root';
    decoy.append(outside);
    document.body.prepend(decoy);
    const { fixture, host, scrollIntoView } = setup();
    host.renderedChapterId.set('iam.users');
    fixture.detectChanges();

    host.scroll.scrollTo({ chapterId: 'iam.users', sectionId: 'iam.users--target' });
    fixture.detectChanges();
    await fixture.whenStable();

    expect(scrollIntoView).toHaveBeenCalledTimes(1);
    expect(scrollIntoView.mock.contexts[0]).toBe(
      fixture.nativeElement.querySelector('[id="iam.users--target"]'),
    );
    expect(scrollIntoView.mock.contexts[0]).not.toBe(outside);
  });

  it('scrolls the root to the top for a location without section when asked to', async () => {
    const { fixture, host } = setup(true);
    const scrollTo = vi.fn();
    fixture.nativeElement.scrollTo = scrollTo;
    host.renderedChapterId.set('iam.users');
    fixture.detectChanges();

    host.scroll.scrollTo({ chapterId: 'iam.users', sectionId: null });
    fixture.detectChanges();
    await fixture.whenStable();

    expect(scrollTo).toHaveBeenCalledWith({ top: 0 });
    expect(host.scroll.pending()).toBeNull();
  });
});
