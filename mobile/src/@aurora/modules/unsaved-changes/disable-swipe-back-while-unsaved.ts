import { DestroyRef, effect, ElementRef, inject, Signal, signal, untracked } from '@angular/core';
import { Config, IonRouterOutlet } from '@ionic/angular';

/**
 * Call from the constructor of a form page. The iOS swipe plays its whole animation and only then
 * asks the router to navigate, so a guard that rejects would find the page already slid away:
 * while the form has changes the swipe is disabled instead.
 *
 * The outlet is shared by every page, so the setting is applied on `ionViewWillEnter` and undone
 * on `ionViewWillLeave`; a page kept alive in the stack must not leave the swipe off for the next.
 */
export function disableSwipeBackWhileUnsaved(hasChanges: Signal<boolean>): void {
  const outlet = inject(IonRouterOutlet);
  const config = inject(Config);
  const host = inject(ElementRef).nativeElement as HTMLElement;
  const destroyRef = inject(DestroyRef);

  const isVisible = signal(false);
  const defaultSwipe = (): boolean => config.getBoolean('swipeBackEnabled', false);

  const onEnter = (): void => {
    isVisible.set(true);
    outlet.swipeGesture = !hasChanges() && defaultSwipe();
  };
  const onLeave = (): void => {
    isVisible.set(false);
    outlet.swipeGesture = defaultSwipe();
  };

  host.addEventListener('ionViewWillEnter', onEnter);
  host.addEventListener('ionViewWillLeave', onLeave);
  destroyRef.onDestroy(() => {
    host.removeEventListener('ionViewWillEnter', onEnter);
    host.removeEventListener('ionViewWillLeave', onLeave);
  });

  effect(() => {
    const dirty = hasChanges();
    if (untracked(isVisible)) outlet.swipeGesture = !dirty && defaultSwipe();
  });
}
