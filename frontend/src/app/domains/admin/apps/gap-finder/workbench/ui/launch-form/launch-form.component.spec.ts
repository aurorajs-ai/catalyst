/**
 * TDD spec for `LaunchForm` (dual-review fixes on the V2 launch view, design D8):
 *
 * - Peer-override reset (fix #3): `discardedPeers`/`addedPeers` must reset whenever `proposedPeers`
 *   changes identity — that happens every time the page validates a NEW ticker (either the
 *   immediate `[]` reset on ticker input, or the resolved peers-preview array). Without the reset,
 *   edits made for a previous ticker (e.g. AAPL) leak into `buildPeerOverrides()` for the next one
 *   (e.g. KO), corrupting the launch payload.
 * - Launch gating (fix #5b): `canLaunch` must be false while a run is in flight (`launching`
 *   input true), even when the ticker is otherwise valid — this is the form-side half of the
 *   double-launch/double-poll race fix (the page-side half is the `switchMap`-based poll
 *   cancellation covered in `launch.page.spec.ts`).
 */
import '@angular/compiler';
import { ComponentFixture, TestBed } from '@angular/core/testing';
import { LaunchForm } from './launch-form.component';

describe('LaunchForm — peer overrides reset when the ticker context changes', () => {
  let fixture: ComponentFixture<LaunchForm>;

  beforeEach(() => {
    TestBed.configureTestingModule({ imports: [LaunchForm] });
    fixture = TestBed.createComponent(LaunchForm);
  });

  it('clears discards/manual adds made for a previous ticker once proposedPeers changes', () => {
    const component = fixture.componentInstance;

    // T1 (e.g. AAPL): proposed peers arrive, user edits the set.
    fixture.componentRef.setInput('proposedPeers', ['MSFT', 'GOOGL']);
    fixture.detectChanges();

    component.onTogglePeer('MSFT'); // discard MSFT
    component.onNewPeerInput({ target: { value: 'nflx' } } as unknown as Event);
    component.onAddPeer(new Event('submit')); // add NFLX

    expect(component['buildPeerOverrides']()).toEqual({ add: ['NFLX'], remove: ['MSFT'] });

    // T2 (e.g. KO): the page validates a new ticker and pushes a fresh proposedPeers array.
    fixture.componentRef.setInput('proposedPeers', ['PEP']);
    fixture.detectChanges();

    // The AAPL-era edits must NOT leak into KO's launch payload.
    expect(component['buildPeerOverrides']()).toBeUndefined();
    expect(component['discardedPeers']().size).toBe(0);
    expect(component['addedPeers']()).toEqual([]);
  });

  it('also resets when the ticker becomes empty (proposedPeers reset to [])', () => {
    const component = fixture.componentInstance;

    fixture.componentRef.setInput('proposedPeers', ['MSFT']);
    fixture.detectChanges();
    component.onTogglePeer('MSFT');
    expect(component['discardedPeers']().has('MSFT')).toBe(true);

    fixture.componentRef.setInput('proposedPeers', []);
    fixture.detectChanges();

    expect(component['discardedPeers']().size).toBe(0);
  });
});

describe('LaunchForm — initialTicker prefill (add-gap-finder-triage-view, «Estudiar» cross-link)', () => {
  let fixture: ComponentFixture<LaunchForm>;

  beforeEach(() => {
    TestBed.configureTestingModule({ imports: [LaunchForm] });
    fixture = TestBed.createComponent(LaunchForm);
  });

  it('seeds the displayed ticker value from initialTicker', () => {
    const component = fixture.componentInstance;

    fixture.componentRef.setInput('initialTicker', 'AAPL');
    fixture.detectChanges();

    expect(component['tickerValue']()).toBe('AAPL');
  });

  it('user typing after the prefill overrides the seeded value (the seed must not fight keystrokes)', () => {
    const component = fixture.componentInstance;

    fixture.componentRef.setInput('initialTicker', 'AAPL');
    fixture.detectChanges();
    expect(component['tickerValue']()).toBe('AAPL');

    component.onTickerInput({ target: { value: 'KO' } } as unknown as Event);

    expect(component['tickerValue']()).toBe('KO');
  });

  it('does not seed anything when initialTicker is null (hand-typed flow, unaffected)', () => {
    const component = fixture.componentInstance;

    fixture.detectChanges();

    expect(component['tickerValue']()).toBe('');
  });
});

describe('LaunchForm — launch gating while a run is in flight', () => {
  let fixture: ComponentFixture<LaunchForm>;

  beforeEach(() => {
    TestBed.configureTestingModule({ imports: [LaunchForm] });
    fixture = TestBed.createComponent(LaunchForm);
  });

  it('canLaunch is false while launching, even if the ticker is valid', () => {
    const component = fixture.componentInstance;
    fixture.componentRef.setInput('validity', { status: 'valid' });
    fixture.componentRef.setInput('launching', true);
    fixture.detectChanges();

    expect(component['canLaunch']()).toBe(false);
  });

  it('canLaunch is true once launching clears, given a valid ticker', () => {
    const component = fixture.componentInstance;
    fixture.componentRef.setInput('validity', { status: 'valid' });
    fixture.componentRef.setInput('launching', true);
    fixture.detectChanges();
    expect(component['canLaunch']()).toBe(false);

    fixture.componentRef.setInput('launching', false);
    fixture.detectChanges();
    expect(component['canLaunch']()).toBe(true);
  });
});
