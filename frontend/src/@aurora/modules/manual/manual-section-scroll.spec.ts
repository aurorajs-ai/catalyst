import '@angular/compiler';
import { Component, signal } from '@angular/core';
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
  readonly renderedChapterId = signal<string | null>(null);
  readonly scroll = injectSectionScroll(() => this.renderedChapterId());
}

function setup() {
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
});
