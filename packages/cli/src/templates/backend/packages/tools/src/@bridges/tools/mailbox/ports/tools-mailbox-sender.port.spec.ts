import type { ToolsMailboxOutgoingMail } from './tools-mailbox-sender.port.js';

// The assertions of this suite are compile-time: `tsc --noEmit` fails when the union stops
// accepting a valid mail, or stops rejecting a mail with no body (unused `@ts-expect-error`).
describe('ToolsMailboxOutgoingMail', () => {
  it('accepts an html body, a text body or both, and rejects a mail with neither', () => {
    const htmlOnly: ToolsMailboxOutgoingMail = { to: 'a@x.com', subject: 'S', html: '<p>h</p>' };
    const textOnly: ToolsMailboxOutgoingMail = { to: 'a@x.com', subject: 'S', text: 'h' };
    const both: ToolsMailboxOutgoingMail = {
      to: 'a@x.com',
      subject: 'S',
      html: '<p>h</p>',
      text: 'h',
    };
    // @ts-expect-error a mail needs an html body, a text body or both
    const neither: ToolsMailboxOutgoingMail = { to: 'a@x.com', subject: 'S' };

    expect([htmlOnly, textOnly, both, neither]).toHaveLength(4);
  });
});
