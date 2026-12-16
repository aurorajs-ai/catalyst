import { Location } from '@angular/common';
import { provideLocationMocks } from '@angular/common/testing';
import {
  ApplicationInitStatus,
  ChangeDetectionStrategy,
  Component,
  ElementRef,
  inject,
  signal,
} from '@angular/core';
import { TestBed } from '@angular/core/testing';
import { provideRouter, Router, withRouterConfig } from '@angular/router';
import { RouterTestingHarness } from '@angular/router/testing';
import { AlertController, IonRouterOutlet, provideIonicAngular } from '@ionic/angular';
import { provideLang } from '../lang';
import { disableSwipeBackWhileUnsaved } from './disable-swipe-back-while-unsaved';
import { HasUnsavedChanges, unsavedChangesGuard } from './unsaved-changes.guard';

@Component({
  selector: 'app-form-page',
  template: '',
  changeDetection: ChangeDetectionStrategy.OnPush,
})
class FormPage implements HasUnsavedChanges {
  readonly changed = signal(false);
  hasUnsavedChanges(): boolean {
    return this.changed();
  }
}

@Component({
  selector: 'app-other-page',
  template: '',
  changeDetection: ChangeDetectionStrategy.OnPush,
})
class OtherPage {}

interface AlertOptions {
  header: string;
  message: string;
  buttons: Array<{ text: string; role: string }>;
}

describe('unsavedChangesGuard', () => {
  let answer: string;
  const create = vi.fn(async (options: AlertOptions) => ({
    options,
    present: async () => undefined,
    onDidDismiss: async () => ({ role: answer }),
  }));

  async function openForm(): Promise<{ harness: RouterTestingHarness; form: FormPage }> {
    TestBed.configureTestingModule({
      providers: [
        provideLocationMocks(),
        provideRouter(
          [
            { path: 'other', component: OtherPage },
            { path: 'form', component: FormPage, canDeactivate: [unsavedChangesGuard] },
          ],
          withRouterConfig({ canceledNavigationResolution: 'computed' }),
        ),
        ...provideLang(),
        { provide: AlertController, useValue: { create } },
      ],
    });
    await TestBed.inject(ApplicationInitStatus).donePromise;
    // Without it the router ignores the popstate of the back button, as it does before bootstrap
    TestBed.inject(Router).setUpLocationChangeListener();
    const harness = await RouterTestingHarness.create();
    await harness.navigateByUrl('/other');
    const form = await harness.navigateByUrl('/form', FormPage);
    return { harness, form };
  }

  beforeEach(() => {
    create.mockClear();
    answer = 'cancel';
  });

  it('leaves a clean form without asking', async () => {
    const { harness } = await openForm();

    await harness.navigateByUrl('/other');

    expect(create).not.toHaveBeenCalled();
    expect(TestBed.inject(Router).url).toBe('/other');
  });

  it('asks before a link leaves a form with changes, and cancel keeps the form', async () => {
    const { harness, form } = await openForm();
    form.changed.set(true);

    await harness.navigateByUrl('/other');

    expect(create).toHaveBeenCalledTimes(1);
    const options = create.mock.calls[0][0];
    expect(options.buttons.map((button) => button.role)).toEqual(['cancel', 'confirm']);
    expect(options.header).not.toBe('UnsavedChangesTitle');
    expect(TestBed.inject(Router).url).toBe('/form');
  });

  it('leaves a form with changes when the user confirms', async () => {
    const { harness, form } = await openForm();
    form.changed.set(true);
    answer = 'confirm';

    await harness.navigateByUrl('/other');

    expect(TestBed.inject(Router).url).toBe('/other');
  });

  it('treats a dismissed alert (hardware back, backdrop) as staying', async () => {
    const { harness, form } = await openForm();
    form.changed.set(true);
    answer = 'backdrop';

    await harness.navigateByUrl('/other');

    expect(TestBed.inject(Router).url).toBe('/form');
  });

  it('asks on the back button and restores the history entry when the user stays', async () => {
    const { harness, form } = await openForm();
    form.changed.set(true);
    const location = TestBed.inject(Location);

    location.back();
    await harness.fixture.whenStable();
    await new Promise((resolve) => setTimeout(resolve));

    expect(create).toHaveBeenCalledTimes(1);
    expect(TestBed.inject(Router).url).toBe('/form');
    expect(location.path()).toBe('/form');
  });

  it('leaves on the back button when the user confirms', async () => {
    const { harness, form } = await openForm();
    form.changed.set(true);
    answer = 'confirm';

    TestBed.inject(Location).back();
    await harness.fixture.whenStable();
    await new Promise((resolve) => setTimeout(resolve));

    expect(TestBed.inject(Router).url).toBe('/other');
  });
});

@Component({
  selector: 'app-swipe-page',
  template: '',
  changeDetection: ChangeDetectionStrategy.OnPush,
})
class SwipePage {
  readonly changed = signal(false);
  readonly host: HTMLElement = inject(ElementRef).nativeElement;
  constructor() {
    disableSwipeBackWhileUnsaved(this.changed);
  }
}

describe('disableSwipeBackWhileUnsaved', () => {
  let swipeGesture: boolean | undefined;

  function createPage(): SwipePage {
    TestBed.configureTestingModule({
      providers: [
        provideIonicAngular({ swipeBackEnabled: true }),
        {
          provide: IonRouterOutlet,
          useValue: {
            set swipeGesture(value: boolean) {
              swipeGesture = value;
            },
          },
        },
      ],
    });
    const fixture = TestBed.createComponent(SwipePage);
    fixture.detectChanges();
    return fixture.componentInstance;
  }

  const dispatch = (page: SwipePage, name: string) =>
    page.host.dispatchEvent(new CustomEvent(name));

  beforeEach(() => (swipeGesture = undefined));

  it('keeps the swipe enabled while the form is clean', async () => {
    const page = createPage();
    await TestBed.inject(ApplicationInitStatus).donePromise;
    dispatch(page, 'ionViewWillEnter');

    expect(swipeGesture).toBe(true);
  });

  it('disables the swipe as soon as the form has changes', async () => {
    const page = createPage();
    dispatch(page, 'ionViewWillEnter');

    page.changed.set(true);
    TestBed.tick();

    expect(swipeGesture).toBe(false);
  });

  it('enables it again when the changes are gone', () => {
    const page = createPage();
    dispatch(page, 'ionViewWillEnter');
    page.changed.set(true);
    TestBed.tick();

    page.changed.set(false);
    TestBed.tick();

    expect(swipeGesture).toBe(true);
  });

  it('does not keep the swipe disabled for the page that replaces it', () => {
    const page = createPage();
    dispatch(page, 'ionViewWillEnter');
    page.changed.set(true);
    TestBed.tick();

    dispatch(page, 'ionViewWillLeave');

    expect(swipeGesture).toBe(true);
  });

  it('disables it again when the page is entered back with changes', () => {
    const page = createPage();
    dispatch(page, 'ionViewWillEnter');
    page.changed.set(true);
    dispatch(page, 'ionViewWillLeave');

    dispatch(page, 'ionViewWillEnter');

    expect(swipeGesture).toBe(false);
  });
});
