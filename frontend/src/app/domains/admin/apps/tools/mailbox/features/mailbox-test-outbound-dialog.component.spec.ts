/**
 * TDD spec for MailboxTestOutboundDialogComponent (add-tools-mailbox-catalog, 8.3): the outbound
 * test sends a REAL e-mail, so it asks for a valid recipient before it runs.
 */
import '@angular/compiler';
import { ComponentFixture, TestBed } from '@angular/core/testing';
import { TranslocoTestingModule } from '@jsverse/transloco';
import { MailboxTestOutboundDialogComponent } from './mailbox-test-outbound-dialog.component';

describe('MailboxTestOutboundDialogComponent (TDD 8.3)', () => {
  let fixture: ComponentFixture<MailboxTestOutboundDialogComponent>;
  let component: MailboxTestOutboundDialogComponent;
  let confirmed: string[];

  beforeEach(async () => {
    await TestBed.configureTestingModule({
      imports: [
        MailboxTestOutboundDialogComponent,
        TranslocoTestingModule.forRoot({
          langs: { en: {}, es: {} },
          translocoConfig: { defaultLang: 'en' },
        }),
      ],
    }).compileComponents();
    fixture = TestBed.createComponent(MailboxTestOutboundDialogComponent);
    component = fixture.componentInstance;
    confirmed = [];
    component.confirmed.subscribe((recipient) => confirmed.push(recipient));
    component.open.set(true);
  });

  it('confirms a valid recipient and closes', () => {
    component.signalForm.recipient().value.set('ops@example.com');

    component.confirm();

    expect(confirmed).toEqual(['ops@example.com']);
    expect(component.open()).toBe(false);
  });

  it('does not confirm an empty recipient and stays open', () => {
    component.confirm();

    expect(confirmed).toEqual([]);
    expect(component.open()).toBe(true);
  });

  it('does not confirm something that is not an e-mail address', () => {
    component.signalForm.recipient().value.set('not-an-address');

    component.confirm();

    expect(confirmed).toEqual([]);
    expect(component.open()).toBe(true);
  });

  it('forgets the recipient once confirmed, so the next test starts clean', () => {
    component.signalForm.recipient().value.set('ops@example.com');

    component.confirm();

    expect(component.signalForm.recipient().value()).toBe('');
  });
});
