// Hand-written protocol-flow (no *.module.yaml) — barrel-and-spread convention (HR-FLOWS-001).
// `tools.module.ts` spreads `ToolsAssistantVoiceGateways` into its `providers:` array.
export { ToolsAssistantVoiceGateway } from './gateways/tools-assistant-voice.gateway.js';

import { ToolsAssistantVoiceGateway } from './gateways/tools-assistant-voice.gateway.js';

export const ToolsAssistantVoiceGateways = [ToolsAssistantVoiceGateway];
