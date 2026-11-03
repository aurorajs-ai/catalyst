/**
 * The admin layout renders the one help-assistant component a package binds through the
 * `HelpAssistantEntry` port, once it loads, and nothing when no package binds it (the scaffold).
 */
import { NgComponentOutlet } from '@angular/common';
import '@angular/compiler';
import { Component } from '@angular/core';
import { TestBed } from '@angular/core/testing';
import { HelpAssistantEntry } from '@aurora/modules/manual';
import AdminLayout from './layout.component';

@Component({ selector: 'app-sidebar', template: '<ng-content />' })
class SidebarStub {}

@Component({ selector: 'app-site-header', template: '' })
class SiteHeaderStub {}

@Component({ selector: 'au-manual-help-panel', template: '' })
class HelpPanelStub {}

@Component({ selector: 'hlm-toaster', template: '' })
class ToasterStub {}

@Component({ selector: 'router-outlet', template: '' })
class RouterOutletStub {}

@Component({ selector: 'test-assistant', template: 'assistant-marker' })
class AssistantStub {}

class AssistantEntryStub extends HelpAssistantEntry {
  loadComponent(): Promise<typeof AssistantStub> {
    return Promise.resolve(AssistantStub);
  }
}

async function render(withEntry: boolean): Promise<HTMLElement> {
  TestBed.configureTestingModule({
    providers: withEntry ? [{ provide: HelpAssistantEntry, useClass: AssistantEntryStub }] : [],
  });
  TestBed.overrideComponent(AdminLayout, {
    set: {
      imports: [
        NgComponentOutlet,
        SidebarStub,
        SiteHeaderStub,
        HelpPanelStub,
        ToasterStub,
        RouterOutletStub,
      ],
    },
  });
  const fixture = TestBed.createComponent(AdminLayout);
  fixture.detectChanges();
  await fixture.whenStable();
  fixture.detectChanges();

  return fixture.nativeElement as HTMLElement;
}

describe('AdminLayout help assistant', () => {
  it('renders the component the bound HelpAssistantEntry loads', async () => {
    const element = await render(true);

    expect(element.querySelector('test-assistant')).not.toBeNull();
    expect(element.textContent).toContain('assistant-marker');
  });

  it('renders no assistant when nothing is bound', async () => {
    const element = await render(false);

    expect(element.querySelector('test-assistant')).toBeNull();
    expect(element.textContent).not.toContain('assistant-marker');
  });
});
