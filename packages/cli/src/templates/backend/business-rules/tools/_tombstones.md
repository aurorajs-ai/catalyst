# Lápidas de tools

> Reglas derogadas de este bounded context. Su identificador no se reutiliza. El texto completo está en
> el historial de git y en el cambio que la derogó.

| ID | Título | Derogada | Cambio | Sucesoras |
| --- | --- | --- | --- | --- |
| BR-TOOLS-ASSISTANT-USAGE-002 | El asistente solo ofrece acciones declaradas por la pantalla, a pantallas que la cuenta puede abrir, y nunca envía ni guarda un formulario | 2026-11-11 | openspec/changes/archive/2026-11-11-add-guided-action-prefill/ | — |
| BR-TOOLS-ASSISTANT-USAGE-007 | El canal de voz solo se ofrece con el asistente encendido y al menos un modo de escucha activado; el chat ofrece exactamente los modos activados y el audio solo sale del navegador mientras hay una sesión de voz abierta, que se cierra por gesto, por fin de intercambio o cuando el chat se pliega, se oculta o deja la página | 2026-11-24 | openspec/changes/archive/2026-11-24-add-assistant-voice-barge-in-and-streaming/ | — |
| BR-TOOLS-ASSISTANT-USAGE-008 | La transcripción de una frase se muestra al usuario antes de preguntarse y se pregunta por el mismo camino que una pregunta escrita; la voz cambia solo la forma de entrada y salida y no añade ninguna capacidad | 2026-11-24 | openspec/changes/archive/2026-11-24-add-assistant-voice-barge-in-and-streaming/ | — |
| BR-TOOLS-ASSISTANT-USAGE-009 | El asistente solo pronuncia la respuesta de un turno guardado de la cuenta del token; las citas y las acciones siguen siendo botones del chat y nunca se pronuncian ni se ejecutan por voz | 2026-11-24 | openspec/changes/archive/2026-11-24-add-assistant-voice-barge-in-and-streaming/ | — |
| BR-TOOLS-MAILBOX-003 | El envío saliente usa siempre la dirección del buzón como remitente y falla de forma visible si el mailer está deshabilitado | 2026-10-28 | T-318 | BR-TOOLS-MAILBOX-004 |
| BR-TOOLS-TABLE-VIEW-004 | Hay una sola vista predeterminada personal por cuenta y tabla, y solo guarda columnas | 2026-12-02 | openspec/changes/archive/2026-12-02-add-table-views-manager/ | — |
| BR-TOOLS-ASSISTANT-USAGE-001 | Toda llamada al proveedor registra los tokens que este reporta; con el límite o el tope alcanzados no se llama | 2026-12-23 | openspec/changes/archive/2026-12-23-add-agent-manager/ | BR-TOOLS-ASSISTANT-USAGE-014 |
| BR-TOOLS-ASSISTANT-USAGE-POLICY-001 | El límite mensual de una cuenta es el mayor entre las políticas de sus roles | 2026-12-23 | openspec/changes/archive/2026-12-23-add-agent-manager/ | BR-TOOLS-ASSISTANT-USAGE-POLICY-002 |
