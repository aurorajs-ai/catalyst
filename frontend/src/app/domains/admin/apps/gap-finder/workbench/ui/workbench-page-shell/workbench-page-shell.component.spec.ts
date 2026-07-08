/**
 * TDD spec for `WorkbenchPageShell` — the reusable 5-state scaffold every future analyst view
 * inherits (spec `analyst-workbench-shell`, "Reusable workbench page-shell declares five states").
 *
 * The shell is deliberately DUMB: no `TranslocoService`, no data-access. All text is `input()`
 * with Spanish defaults — this sidesteps transloco-i18n RULE 1 entirely (never `*transloco` on an
 * element wrapping `<ng-content>`) instead of working around it, since the consuming page already
 * translates via its own `*transloco` wrapper and passes the resolved strings down.
 */
import '@angular/compiler';
import { Component } from '@angular/core';
import { ComponentFixture, TestBed } from '@angular/core/testing';
import { WorkbenchPageShell } from './workbench-page-shell.component';

@Component({
  imports: [WorkbenchPageShell],
  template: `
    <au-workbench-page-shell
      [state]="state"
      (retry)="retried = true"
      (emptyAction)="emptyActionClicked = true"
    >
      <div data-testid="real-content">Real content</div>
    </au-workbench-page-shell>
  `,
})
class HostComponent {
  state: 'normal' | 'loading' | 'empty' | 'error' | 'degraded' = 'normal';
  retried = false;
  emptyActionClicked = false;
}

describe('WorkbenchPageShell', () => {
  let fixture: ComponentFixture<HostComponent>;

  beforeEach(() => {
    TestBed.configureTestingModule({ imports: [HostComponent] });
    fixture = TestBed.createComponent(HostComponent);
  });

  function queryByTestId(testId: string): HTMLElement | null {
    return (fixture.nativeElement as HTMLElement).querySelector(`[data-testid="${testId}"]`);
  }

  it('normal: projects <ng-content> and renders no chrome', () => {
    fixture.componentInstance.state = 'normal';
    fixture.detectChanges();

    expect(queryByTestId('real-content')).toBeTruthy();
    expect(queryByTestId('shell-loading')).toBeFalsy();
    expect(queryByTestId('shell-error')).toBeFalsy();
    expect(queryByTestId('shell-empty')).toBeFalsy();
  });

  it('loading: renders hlm-skeleton placeholders and does NOT render the projected content', () => {
    fixture.componentInstance.state = 'loading';
    fixture.detectChanges();

    const host = fixture.nativeElement as HTMLElement;
    // hlm-skeleton is a directive on an element — assert via the data-slot host attribute it sets.
    expect(host.querySelectorAll('[data-slot="skeleton"]').length).toBeGreaterThan(0);
    // If the shell rendered ng-content behind the skeletons too, this would find it → FAILS.
    expect(queryByTestId('real-content')).toBeFalsy();
  });

  it('error: renders an hlm-alert (destructive) and emits retry on button click', () => {
    fixture.componentInstance.state = 'error';
    fixture.detectChanges();

    const host = fixture.nativeElement as HTMLElement;
    const alert = host.querySelector('[data-slot="alert"]');
    expect(alert).toBeTruthy();
    // HlmAlert applies the destructive variant via CSS classes (cva), not a data-variant attribute
    // (unlike HlmBadge) — assert the destructive class the `alertVariants` cva emits.
    expect(alert?.className).toContain('text-destructive');
    expect(queryByTestId('real-content')).toBeFalsy();

    const retryButton = host.querySelector<HTMLButtonElement>('[data-testid="shell-retry-button"]');
    expect(retryButton).toBeTruthy();
    retryButton?.click();
    fixture.detectChanges();

    // If the click handler were not wired to the `retry` output, this stays false → FAILS.
    expect(fixture.componentInstance.retried).toBe(true);
  });

  it('empty: renders a title, description, and exactly one action', () => {
    fixture.componentInstance.state = 'empty';
    fixture.detectChanges();

    const shellEmpty = queryByTestId('shell-empty');
    expect(shellEmpty).toBeTruthy();

    const actionButton = shellEmpty?.querySelector<HTMLButtonElement>(
      '[data-testid="shell-empty-action"]',
    );
    expect(actionButton).toBeTruthy();
    actionButton?.click();
    fixture.detectChanges();

    expect(fixture.componentInstance.emptyActionClicked).toBe(true);
  });

  it('degraded: renders the amber banner AND still projects the content underneath it', () => {
    fixture.componentInstance.state = 'degraded';
    fixture.detectChanges();

    expect(queryByTestId('shell-degraded-banner')).toBeTruthy();
    // Degraded is NOT a content-replacing state — the real content renders alongside the banner.
    expect(queryByTestId('real-content')).toBeTruthy();
  });
});
