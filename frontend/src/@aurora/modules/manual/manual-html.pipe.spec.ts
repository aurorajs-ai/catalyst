import '@angular/compiler';
import { Component } from '@angular/core';
import { TestBed } from '@angular/core/testing';
import { ManualHtmlPipe } from './manual-html.pipe';

const VIDEO_HTML =
  '<video src="demo.mp4" autoplay muted loop playsinline></video><script>alert(1)</script>';

@Component({
  imports: [ManualHtmlPipe],
  template: `
    <div
      id="trusted"
      [innerHTML]="html | auManualHtml"
    ></div>
    <div
      id="plain"
      [innerHTML]="html"
    ></div>
  `,
})
class HostComponent {
  html = VIDEO_HTML;
}

describe('ManualHtmlPipe', () => {
  it('keeps playsinline and the other video attributes in the rendered DOM', () => {
    const fixture = TestBed.createComponent(HostComponent);
    fixture.detectChanges();

    const video = fixture.nativeElement.querySelector('#trusted video') as HTMLVideoElement;

    expect(video).not.toBeNull();
    for (const attribute of ['autoplay', 'muted', 'loop', 'playsinline', 'src']) {
      expect(video.hasAttribute(attribute), attribute).toBe(true);
    }
  });

  it('is the reason the bypass exists: the default sanitizer strips playsinline', () => {
    const fixture = TestBed.createComponent(HostComponent);
    fixture.detectChanges();

    const video = fixture.nativeElement.querySelector('#plain video') as HTMLVideoElement;

    expect(video.hasAttribute('playsinline')).toBe(false);
  });
});
