import { manualOpenScreenRoute } from '@aurora/modules/manual/domain/index.js';
import type { ToolsAssistantModelOpenScreen } from '../../domain/index.js';

/**
 * The screen a question is asked from, by the rule the manual search ranks with. It is resolved
 * against the sections sent, so its route is the `route` attribute of the sections that document
 * it; when none does, the model still learns the route the user is on.
 */
export function toolsAssistantReadOpenScreen(
  route: string | undefined,
  sections: readonly { route: string | null; screen: string | null }[],
): ToolsAssistantModelOpenScreen | null {
  if (!route) return null;

  const open = manualOpenScreenRoute(sections, route);
  if (open === null) return { route, title: null };

  return { route: open, title: sections.find((section) => section.route === open)?.screen ?? null };
}
