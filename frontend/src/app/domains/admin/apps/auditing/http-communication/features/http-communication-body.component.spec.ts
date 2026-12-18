import '@angular/compiler';
import { ComponentFixture, TestBed } from '@angular/core/testing';
import { TranslocoTestingModule } from '@jsverse/transloco';
import HttpCommunicationBodyComponent from './http-communication-body.component';

interface BodyInputs {
  body: string | null;
  size: number | null;
  truncated: boolean;
  captureLevel: 'METADATA' | 'PAYLOAD';
}

describe('HttpCommunicationBodyComponent', () => {
  let fixture: ComponentFixture<HttpCommunicationBodyComponent>;

  async function render(inputs: BodyInputs): Promise<void> {
    for (const [name, value] of Object.entries(inputs)) {
      fixture.componentRef.setInput(name, value);
    }
    fixture.detectChanges();
    await fixture.whenStable();
  }

  const root = (): HTMLElement => fixture.nativeElement.querySelector('[data-body-state]');
  const state = (): string | null => root().getAttribute('data-body-state');
  const text = (): string => root().textContent?.trim() ?? '';

  beforeEach(async () => {
    await TestBed.configureTestingModule({
      imports: [
        HttpCommunicationBodyComponent,
        TranslocoTestingModule.forRoot({
          langs: { en: {} },
          translocoConfig: { defaultLang: 'en' },
        }),
      ],
    }).compileComponents();

    fixture = TestBed.createComponent(HttpCommunicationBodyComponent);
  });

  it('shows a stored body as received, keeping its line breaks and long lines wrapped', async () => {
    const body = '{\n  "a": "' + 'x'.repeat(500) + '"\n}';
    await render({ body, size: 520, truncated: false, captureLevel: 'PAYLOAD' });

    expect(state()).toBe('stored');
    expect(root().textContent).toBe(body);
    expect(root().className).toContain('whitespace-pre-wrap');
  });

  it('shows a stored body that was cut as stored, not as omitted', async () => {
    await render({ body: 'abc', size: 99_999, truncated: true, captureLevel: 'PAYLOAD' });

    expect(state()).toBe('stored');
  });

  it('reads an omitted body (null and truncated) as not stored', async () => {
    await render({ body: null, size: 612, truncated: true, captureLevel: 'PAYLOAD' });

    expect(state()).toBe('omitted');
    expect(text()).toContain('BodyNotStored');
  });

  it('reads a payload body that arrived but was not kept (null, not truncated, with a size) as not stored', async () => {
    await render({ body: null, size: 2048, truncated: false, captureLevel: 'PAYLOAD' });

    expect(state()).toBe('omitted');
  });

  it('reads a METADATA record as not captured, distinct from an omitted body', async () => {
    await render({ body: null, size: null, truncated: false, captureLevel: 'METADATA' });

    expect(state()).toBe('not-captured');
    expect(text()).toContain('BodyNotCaptured');
  });

  it('reads a payload record with no body at all as no body', async () => {
    await render({ body: null, size: null, truncated: false, captureLevel: 'PAYLOAD' });

    expect(state()).toBe('empty');
    expect(text()).toContain('NoBody');
  });
});
