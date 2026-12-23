/**
 * On-demand contract suite of the help-center assistant adapter (change
 * `add-help-center-assistant`, task 2.9, design D13). It sends real questions to the real model
 * against the real compiled manual, so it needs `ANTHROPIC_API_KEY`, spends money and is never run
 * by CI. Without the key it skips. See README.md.
 */

import { TOOLS_ASSISTANT_AGENT } from '@app/tools/agents/assistant.agent.js';
import { ToolsAssistantAgentModelService } from '@app/tools/agents/infrastructure/tools-assistant-agent-model.service.js';
import { toolsAssistantAgentRunnerFixture } from '@app/tools/agents/testing/tools-assistant-agent-runner.fixture.js';
import { ToolsAnthropicAgentProviderService } from '@app/tools/anthropic/index.js';
import { MAX_ASSISTANT_SECTIONS } from '@app/tools/assistant-usage/application/ask-assistant/tools-ask-assistant-assistant-usage.handler.js';
import type { ToolsAssistantModel } from '@app/tools/assistant-usage/domain/index.js';
import { ToolsOpenAiCompatibleAgentProviderService } from '@app/tools/openai-compatible/index.js';
import {
  DEFAULT_MANUAL_ASSETS_DIR,
  loadManualCatalog,
} from '@aurora/modules/manual/infrastructure/index.js';
import { ManualOramaSearchEngine } from '@aurora/modules/manual/orama/index.js';
import { mkdirSync, readFileSync, writeFileSync } from 'node:fs';
import { dirname, join } from 'node:path';
import { fileURLToPath } from 'node:url';
import { ablationVariants, ablationVerdict } from './harness/ablation.js';
import { loadQuestions } from './harness/questions.js';
import { runQuestions, type RunOptions, type RunResult } from './harness/run.js';
import { summarize, type Summary } from './harness/scoring.js';

const HERE = dirname(fileURLToPath(import.meta.url));
const API_KEY = process.env.ANTHROPIC_API_KEY;
const IS_LOCAL = process.env.CONTRACT_ADAPTER === 'openai-compatible';
const MODEL = process.env.CONTRACT_MODEL ?? (IS_LOCAL ? '' : TOOLS_ASSISTANT_AGENT.content.model);
const LANG = process.env.CONTRACT_LANG ?? 'es';
// The chat sends every candidate up to the production cap, so the main run measures that cap.
const CANDIDATES = Number(process.env.CONTRACT_CANDIDATES ?? MAX_ASSISTANT_SECTIONS);
const COMPARE = (process.env.CONTRACT_COMPARE ?? '3,5').split(',').map(Number);
const IS_ABLATION = process.env.CONTRACT_ABLATE === '1';

// The production adapter of the port over the real runner, with the database faked: version `1.0`
// with the provider and the model of this run. The key (or the server URL) comes from the
// environment. The ablation passes its own system prompt, as a new version of the agent would.
function buildAdapter(systemPrompt?: string): ToolsAssistantModel {
  const httpMonitor = { createFetch: () => globalThis.fetch } as never;
  const provider = IS_LOCAL
    ? new ToolsOpenAiCompatibleAgentProviderService(httpMonitor)
    : new ToolsAnthropicAgentProviderService(httpMonitor);
  const { runner } = toolsAssistantAgentRunnerFixture({
    providers: [provider],
    content: {
      provider: provider.name,
      model: MODEL,
      effort: IS_LOCAL ? 'none' : TOOLS_ASSISTANT_AGENT.content.effort,
      ...(systemPrompt ? { systemPrompt } : {}),
    },
  });

  return new ToolsAssistantAgentModelService(runner);
}

const percent = (value: number) => `${(value * 100).toFixed(0)}%`;

const summarizeRun = ({ scored, errors }: RunResult): Summary => summarize(scored, errors);

const row = (label: string, summary: Summary) => ({
  run: label,
  accuracy: percent(summary.accuracy),
  accuracyTune: percent(summary.byGroup.tune.accuracy),
  accuracyValidate: percent(summary.byGroup.validate.accuracy),
  retrieval: percent(summary.retrievalHitRate),
  falseRefusals: summary.falseRefusals,
  falseAnswers: summary.falseAnswers,
  parseFailures: summary.parseFailures,
  errored: summary.errored,
  avgInputTokens: Math.round(summary.averageInputTokens),
  totalOutputTokens: summary.totalOutputTokens,
  avgOutputTokens: Math.round(summary.averageOutputTokens),
});

// The local adapter needs no key, but it needs the server URL and an explicit model id.
const IS_RUNNABLE = IS_LOCAL
  ? Boolean(process.env.TOOLS_ASSISTANT_LOCAL_MODEL_URL && MODEL)
  : Boolean(API_KEY);

describe.skipIf(!IS_RUNNABLE)(`assistant contract (${MODEL}, ${LANG})`, () => {
  let base: Omit<RunOptions, 'candidates'>;
  const report: Record<string, unknown> = {};

  beforeAll(async () => {
    const language = loadManualCatalog(DEFAULT_MANUAL_ASSETS_DIR).get(LANG);
    if (!language || language.sections.length === 0) {
      throw new Error(`No compiled manual for "${LANG}": run \`pnpm manual:compile\` first.`);
    }

    const search = new ManualOramaSearchEngine();
    await search.index(LANG, language.sections);

    const questions = loadQuestions(
      JSON.parse(readFileSync(join(HERE, `questions.${LANG}.json`), 'utf8')),
    );
    const known = new Set(language.sections.map(({ id }) => id));
    for (const { id, expectedSectionIds } of questions) {
      const unknown = expectedSectionIds.filter((section) => !known.has(section));
      if (unknown.length > 0)
        throw new Error(`Question ${id} expects unknown sections: ${unknown}`);
    }

    base = {
      model: buildAdapter(),
      lang: LANG,
      search,
      language,
      questions,
    };
  });

  afterAll(() => {
    const dir = join(HERE, 'results');
    mkdirSync(dir, { recursive: true });
    const stamp = new Date().toISOString().replaceAll(':', '-');
    writeFileSync(
      join(dir, `assistant-contract-${stamp}.json`),
      JSON.stringify({ model: MODEL, lang: LANG, ...report }, null, 2),
    );
  });

  it(`answers in-scope questions and refuses out-of-scope ones (${CANDIDATES} candidates)`, async () => {
    const run = await runQuestions({ ...base, candidates: CANDIDATES });
    const summary = summarize(run.scored, run.errors);
    report.main = summary;

    console.table([row(`${CANDIDATES} candidates`, summary)]);
    console.log('Failures by layer:', summary.failuresByLayer, 'Failed:', summary.failedIds);
    // Ids, enums and booleans only: the failure records never hold question or answer text.
    console.table(
      summary.failures.map((failure) => ({
        ...failure,
        expectedSectionIds: failure.expectedSectionIds.join(','),
        citedSectionIds: failure.citedSectionIds.join(','),
        expectedActionIds: failure.expectedActionIds.join(','),
        chosenActionIds: failure.chosenActionIds.join(','),
      })),
    );
    console.log('Parse failures:', summary.parseFailures, 'Provider errors:', summary.erroredIds);

    expect(summary.failedIds).toEqual([]);
    expect(summary.erroredIds).toEqual([]);
  }, 3_600_000);

  it('compares candidate counts: accuracy against input tokens', async () => {
    const rows = [];
    for (const candidates of COMPARE) {
      rows.push(
        row(`${candidates} candidates`, summarizeRun(await runQuestions({ ...base, candidates }))),
      );
    }
    report.candidateComparison = rows;

    console.table(rows);
  }, 1_800_000);

  it.skipIf(!IS_ABLATION)(
    'ablates each instruction of the system prompt (CONTRACT_ABLATE=1)',
    async () => {
      const [full, ...variants] = ablationVariants(TOOLS_ASSISTANT_AGENT.content.systemPrompt);
      const runWith = async (system: string): Promise<Summary> =>
        summarizeRun(
          await runQuestions({ ...base, model: buildAdapter(system), candidates: CANDIDATES }),
        );
      const fullSummary = await runWith(full.system);
      const rows = [{ instruction: full.label, ...row('full', fullSummary), verdict: '-' }];

      for (const variant of variants) {
        const summary = await runWith(variant.system);
        rows.push({
          instruction: variant.label,
          ...row('variant', summary),
          verdict: ablationVerdict(fullSummary, summary),
        });
      }
      report.ablation = rows;

      console.table(rows);
    },
    3_600_000,
  );
});
