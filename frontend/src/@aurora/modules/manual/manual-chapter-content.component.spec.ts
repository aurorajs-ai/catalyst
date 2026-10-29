import '@angular/compiler';
import { TestBed } from '@angular/core/testing';
import { provideTransloco, type TranslocoLoader } from '@jsverse/transloco';
import { of } from 'rxjs';
import { ManualChapterContent } from './manual-chapter-content.component';
import type { ManualChapter } from './manual.graphql';

class EmptyLoader implements TranslocoLoader {
  getTranslation() {
    return of({});
  }
}

const HTML = [
  '<p><a id="chapter" href="/manual/iam.account">chapter</a></p>',
  '<p><a id="section" href="/manual/iam.account#iam.account.create-an-account">section</a></p>',
  '<p><a id="external" href="https://example.com/manual/iam.account">external</a></p>',
  '<p><a id="other" href="/iam/account">other</a></p>',
].join('');

const CHAPTER: ManualChapter = {
  id: 'general.welcome',
  title: 'Welcome',
  sections: [{ id: 'general.welcome.intro', title: 'Welcome', html: HTML }],
};

function setup() {
  TestBed.configureTestingModule({
    providers: [
      provideTransloco({
        config: { availableLangs: ['en'], defaultLang: 'en', prodMode: true },
        loader: EmptyLoader,
      }),
    ],
  });
  const fixture = TestBed.createComponent(ManualChapterContent);
  fixture.componentRef.setInput('chapter', CHAPTER);
  fixture.detectChanges();
  const links: { chapterId: string; sectionId: string | null }[] = [];
  fixture.componentInstance.chapterLink.subscribe((link) => links.push(link));
  const root = fixture.nativeElement as HTMLElement;
  const click = (id: string, init: MouseEventInit = {}) => {
    const event = new MouseEvent('click', { bubbles: true, cancelable: true, button: 0, ...init });
    root.querySelector(`#${id}`)!.dispatchEvent(event);
    return event;
  };
  return { click, links };
}

describe('ManualChapterContent links', () => {
  it('emits the chapter of an internal manual link and cancels the navigation', () => {
    const { click, links } = setup();

    const event = click('chapter');

    expect(links).toEqual([{ chapterId: 'iam.account', sectionId: null }]);
    expect(event.defaultPrevented).toBe(true);
  });

  it('emits the section of a link that carries a fragment', () => {
    const { click, links } = setup();

    click('section');

    expect(links).toEqual([
      { chapterId: 'iam.account', sectionId: 'iam.account.create-an-account' },
    ]);
  });

  it('leaves external links and links outside /manual/ to the browser', () => {
    const { click, links } = setup();

    const external = click('external');
    const other = click('other');

    expect(links).toEqual([]);
    expect(external.defaultPrevented).toBe(false);
    expect(other.defaultPrevented).toBe(false);
  });

  it('leaves modified clicks (new tab, new window) to the browser', () => {
    const { click, links } = setup();

    const event = click('chapter', { ctrlKey: true });
    click('chapter', { metaKey: true });
    click('chapter', { shiftKey: true });
    click('chapter', { button: 1 });

    expect(links).toEqual([]);
    expect(event.defaultPrevented).toBe(false);
  });
});
