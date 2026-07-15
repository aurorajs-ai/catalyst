import { PEER_CURATION_SYSTEM_PROMPT } from './peer-curation.prompt';

describe('PEER_CURATION_SYSTEM_PROMPT', () => {
  it('declares an explicit length ceiling for "reason" (F1 fix) matching the zod schema max(500)', () => {
    // The schema caps at 500 (varchar(500)); the prompt asks for a stricter ~300 as headroom so a
    // normal completion never brushes against the hard schema limit.
    expect(PEER_CURATION_SYSTEM_PROMPT).toMatch(/300 CHARACTERS/i);
  });
});
