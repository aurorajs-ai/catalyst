/**
 * Route of the screen on display: the longest section route equal to `route` or a parent of it. A
 * deeper path (`/tools/key-value/edit/1`) is a form of its screen, while `/reporting/report` is its
 * own screen, never `/reporting`. The same rule opens the chapter of the help panel.
 */
export function manualOpenScreenRoute(
  sections: readonly { route: string | null }[],
  route: string,
): string | null {
  let open: string | null = null;
  for (const { route: sectionRoute } of sections) {
    if (sectionRoute === null || (open !== null && sectionRoute.length <= open.length)) continue;
    if (route === sectionRoute || route.startsWith(`${sectionRoute}/`)) open = sectionRoute;
  }
  return open;
}
