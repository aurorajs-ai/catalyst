import type { ManualReadSection } from '@aurora/modules/manual/domain/index.js';
import type { ToolsAssistantModelInput } from '../../domain/index.js';
import { toolsAssistantReadOpenScreen } from './tools-assistant-read-open-screen.function.js';

/** What the model receives from the manual sections read for a question. */
export function toolsAssistantBuildModelContext(
  sections: ManualReadSection[],
  route: string | undefined,
): Pick<ToolsAssistantModelInput, 'sections' | 'actions' | 'openScreen'> {
  const actions = new Map(
    sections.flatMap((section) => section.actions).map((action) => [action.id, action]),
  );

  return {
    sections: sections.map(({ id, title, text, screen, route, navPath, linkedFrom }) => ({
      id,
      title,
      text,
      screen,
      route,
      navPath,
      linkedFrom,
    })),
    actions: [...actions.values()].map(({ id, label, kind, prefill }) => ({
      id,
      label,
      kind,
      prefill,
    })),
    openScreen: toolsAssistantReadOpenScreen(route, sections),
  };
}
