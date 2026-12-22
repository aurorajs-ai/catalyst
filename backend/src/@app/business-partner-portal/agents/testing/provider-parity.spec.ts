import {
  toolsAnswerOrder,
  toolsEmitFrozenRequest,
} from '@app/tools/agents/testing/tools-agent-provider-parity.fixture.js';

const original = process.env['ANTHROPIC_API_KEY'];

describe('agent provider parity: business partner portal', () => {
  beforeAll(() => {
    process.env['ANTHROPIC_API_KEY'] = 'sk-fictitious';
  });

  afterAll(() => {
    if (original === undefined) delete process.env['ANTHROPIC_API_KEY'];
    else process.env['ANTHROPIC_API_KEY'] = original;
  });

  it.each([
    'step-one/pdf-bare',
    'step-one/pdf-extra-fields',
    'step-one/image-legal-entity-tin',
    'step-one/image-extra-fields-and-tin',
    'step-two/profile-all-fields',
    'step-two/profile-empty',
    'step-two/review-with-catalog',
    'step-two/review-without-catalog',
    'step-two/review-empty-catalog',
  ])('emits the frozen request of %s', async (name) => {
    const { frozen, sent } = await toolsEmitFrozenRequest(
      new URL(`./${name}.request.json`, import.meta.url),
    );

    expect(sent).toEqual(frozen);
    expect(toolsAnswerOrder(sent)).toEqual(toolsAnswerOrder(frozen));
  });
});
