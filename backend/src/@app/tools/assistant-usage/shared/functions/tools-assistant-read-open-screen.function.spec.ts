import { toolsAssistantReadOpenScreen } from './tools-assistant-read-open-screen.function.js';

const sections = [
  { route: null, screen: null },
  { route: '/common/country', screen: 'Países' },
  { route: '/common', screen: 'Common' },
  { route: '/reporting/report', screen: 'Informes' },
];

describe('toolsAssistantReadOpenScreen', () => {
  it('is null when the question carries no route', () => {
    expect(toolsAssistantReadOpenScreen(undefined, sections)).toBeNull();
  });

  it('names the screen of the sections whose route is the route asked from', () => {
    expect(toolsAssistantReadOpenScreen('/common/country', sections)).toEqual({
      route: '/common/country',
      title: 'Países',
    });
  });

  it('resolves a form of the screen to the screen, by the longest parent route', () => {
    expect(toolsAssistantReadOpenScreen('/common/country/edit/7', sections)).toEqual({
      route: '/common/country',
      title: 'Países',
    });
  });

  it('never resolves a sibling route that only shares a prefix of characters', () => {
    expect(toolsAssistantReadOpenScreen('/reporting/reports', sections)).toEqual({
      route: '/reporting/reports',
      title: null,
    });
  });

  it('keeps the route asked from, with no title, when no section documents the screen', () => {
    expect(toolsAssistantReadOpenScreen('/iam/role', sections)).toEqual({
      route: '/iam/role',
      title: null,
    });
  });
});
