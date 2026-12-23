import { TestBed } from '@angular/core/testing';
import { toast } from '@spartan-ng/brain/sonner';
import { App } from './app';

describe('App', () => {
  beforeEach(async () => {
    await TestBed.configureTestingModule({
      imports: [App],
    }).compileComponents();
  });

  it('should create the app', () => {
    const fixture = TestBed.createComponent(App);
    const app = fixture.componentInstance;
    expect(app).toBeTruthy();
  });

  it('shows the notices of every route, also before any layout exists', async () => {
    vi.stubGlobal(
      'matchMedia',
      vi.fn().mockReturnValue({ addEventListener: vi.fn(), removeEventListener: vi.fn() }),
    );
    const fixture = TestBed.createComponent(App);
    fixture.detectChanges();

    toast.info('a notice with no layout', { duration: Number.POSITIVE_INFINITY });
    fixture.detectChanges();
    await fixture.whenStable();

    expect(fixture.nativeElement.querySelectorAll('hlm-toaster')).toHaveLength(1);
    expect(fixture.nativeElement.textContent).toContain('a notice with no layout');
    toast.dismiss();
    vi.unstubAllGlobals();
  });
});
