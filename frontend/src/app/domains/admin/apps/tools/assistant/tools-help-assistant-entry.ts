import { Injectable } from '@angular/core';
import { HelpAssistantEntry } from '@aurora/modules/manual';
import { ToolsAssistantChat } from './tools-assistant-chat.component';

/** Binds the `tools` assistant chat to the admin layout's help-assistant port. */
@Injectable()
export class ToolsHelpAssistantEntry extends HelpAssistantEntry {
  readonly component = ToolsAssistantChat;
}
