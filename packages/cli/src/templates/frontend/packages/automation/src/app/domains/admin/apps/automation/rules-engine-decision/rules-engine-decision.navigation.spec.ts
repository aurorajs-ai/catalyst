import { automationIcons } from '../automation-icons.providers';
import { automationNavigation } from '../automation.navigation';

describe('automation navigation: rules engine decisions', () => {
  const group = automationNavigation[0].items!.find((item) => item.title === 'RulesEngine')!;

  it('is the last entry of the rules engine group and needs the access permission', () => {
    expect(group.items!.at(-1)).toEqual({
      title: 'RulesEngineDecisions',
      translation: 'navigation.RulesEngineDecisions',
      url: '/automation/rules-engine-decision',
      icon: 'lucideScale',
      permission: 'automation.rulesEngineDecision.access',
    });
  });

  it('registers the icon the entry uses', () => {
    expect(Object.keys(automationIcons)).toContain('lucideScale');
  });
});
