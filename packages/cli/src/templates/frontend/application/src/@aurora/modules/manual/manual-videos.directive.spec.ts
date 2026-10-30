import '@angular/compiler';
import { Component, signal } from '@angular/core';
import { TestBed } from '@angular/core/testing';
import { vi } from 'vitest';
import { ManualHtmlPipe } from './manual-html.pipe';
import { ManualVideosDirective } from './manual-videos.directive';

@Component({
  imports: [ManualHtmlPipe, ManualVideosDirective],
  template: `
    <div
      [innerHTML]="html() | auManualHtml"
      [auManualVideos]="html()"
    ></div>
  `,
})
class HostComponent {
  readonly html = signal(
    '<video src="a.mp4" autoplay playsinline controls></video><video src="b.mp4" autoplay></video>',
  );
}

function stubReducedMotion(matches: boolean): void {
  vi.stubGlobal(
    'matchMedia',
    vi.fn((query: string) => ({ matches: query.includes('prefers-reduced-motion') && matches })),
  );
}

async function render() {
  const fixture = TestBed.createComponent(HostComponent);
  fixture.detectChanges();
  await fixture.whenStable();
  const videos = Array.from(fixture.nativeElement.querySelectorAll('video')) as HTMLVideoElement[];
  return { fixture, videos };
}

describe('ManualVideosDirective', () => {
  let pause: ReturnType<typeof vi.spyOn>;

  beforeEach(() => {
    pause = vi.spyOn(HTMLMediaElement.prototype, 'pause').mockImplementation(() => undefined);
  });

  afterEach(() => {
    vi.unstubAllGlobals();
    vi.restoreAllMocks();
  });

  it('makes every video muted, looping, inline and without controls', async () => {
    stubReducedMotion(false);

    const { videos } = await render();

    expect(videos).toHaveLength(2);
    for (const video of videos) {
      expect(video.muted).toBe(true);
      expect(video.loop).toBe(true);
      expect(video.hasAttribute('playsinline')).toBe(true);
      expect(video.hasAttribute('controls')).toBe(false);
    }
  });

  it('keeps autoplay and does not pause when reduced motion does not match', async () => {
    stubReducedMotion(false);

    const { videos } = await render();

    expect(videos.every((video) => video.hasAttribute('autoplay'))).toBe(true);
    expect(pause).not.toHaveBeenCalled();
  });

  it('removes autoplay and pauses every video when reduced motion matches', async () => {
    stubReducedMotion(true);

    const { videos } = await render();

    expect(videos.some((video) => video.hasAttribute('autoplay'))).toBe(false);
    expect(pause).toHaveBeenCalledTimes(2);
  });

  it('applies the policy again when the rendered html changes', async () => {
    stubReducedMotion(true);
    const { fixture } = await render();

    fixture.componentInstance.html.set('<video src="c.mp4" autoplay></video>');
    fixture.detectChanges();
    await fixture.whenStable();

    const video = fixture.nativeElement.querySelector('video') as HTMLVideoElement;
    expect(video.getAttribute('src')).toBe('c.mp4');
    expect(video.hasAttribute('autoplay')).toBe(false);
  });
});
