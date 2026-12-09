---
id: doc-16
title: 'PRD — Canal de voz del asistente: perfil local y perfil servicio'
type: specification
created_date: '2026-11-21T23:13:00Z'
updated_date: '2026-11-21T23:17:00Z'
---
# Canal de voz para el asistente de Aurora — perfil local y perfil servicio

## Contexto

Aurora es una plataforma open source (Apache 2.0) que genera aplicaciones empresariales a partir de YAML.
- Backend: NestJS (no negociable), microservicios comunicados por NATS.
- Frontend: Angular 21 + Tailwind 4, con nuestra librería de componentes `au-*`.
- El asistente de Aurora ya funciona por texto: recibe una "fotografía" estructurada de lo que ve el usuario en pantalla y, mediante tools que expone la app, navega, abre formularios, resalta campos y explica estados (p. ej. por qué una factura está bloqueada).
- Las operaciones con efectos en base de datos (crear, editar, eliminar) ya requieren una confirmación generada de forma **programática por la app, no por el modelo**. Esto se mantiene igual en voz.

## Objetivo

Añadir un **canal de voz** al asistente con arquitectura hexagonal (puertos y adaptadores), de forma que cada instalación elija por configuración uno de estos dos perfiles sin tocar código:

1. **Perfil local**: todo se ejecuta en máquinas propias, sin enviar nada a internet.
   - Desarrollo y demos: Mac M3 Max (48 GB, GPU de 40 núcleos).
   - Producción: servidor del cliente (posible GPU NVIDIA).
2. **Perfil servicio**: voz con ElevenLabs y razonamiento con Anthropic (Claude).

El perfil se elige por variables de entorno / configuración por cliente. Debe poder combinarse por pieza (p. ej. transcripción local y razonamiento con Claude).

## Arquitectura esperada

### En el navegador (igual en ambos perfiles)
- **Detección de voz**: Silero VAD con `@ricky0123/vad-web` (onnxruntime-web).
- **Palabra de activación "Aurora"**: openWakeWord ejecutado con onnxruntime-web en un Web Worker (cadena melspectrogram → embedding → clasificador). Una sola captura de micrófono compartida por VAD y wake word.
- **Activación manual desde el asistente**: además de la palabra de activación, el usuario abre y cierra la sesión de voz desde el propio asistente. Replica el modelo de activación manual de Claude Desktop para Mac; su comportamiento exacto (controles, atajos, cierre) se verifica en su documentación actual durante el diseño.
- Solo se envía audio al servidor cuando hay sesión activa (tras la palabra de activación o la activación manual) y el VAD detecta una frase.
- Ventana de conversación con cierre automático tras unos segundos de silencio.
- Indicador visual de estado (escuchando / procesando / hablando) y transcripción visible antes de ejecutar nada.
- Transporte: WebSocket con un gateway de NestJS.

### Puertos en el backend (NestJS)
Define estos puertos con tipos propios y neutros, sin tipos de ningún proveedor:
- `SpeechToTextPort`: audio → texto (con soporte de streaming y resultados parciales).
- `SpeakerVerificationPort`: audio + usuario → coincide / no coincide / dudoso.
- `RelevanceClassifierPort`: texto + contexto de pantalla → ¿va dirigido al asistente?
- `ReasoningPort`: conversación + contexto + tools → respuesta y/o llamadas a herramientas, con un **formato de tools propio**, independiente del proveedor.
- `TextToSpeechPort`: texto → audio en streaming por trozos.

Formato de audio común para todos los adaptadores: entrada PCM 16 bits mono a 16 kHz; salida de síntesis en un formato fijo que el front reproduzca sin conversiones por proveedor.

### Adaptadores

| Puerto | Perfil local | Perfil servicio |
|---|---|---|
| STT | whisper.cpp con Metal o mlx-whisper en Mac; faster-whisper en servidor NVIDIA | ElevenLabs Scribe (modelo en tiempo real) |
| Verificación del hablante | ECAPA (SpeechBrain) | ECAPA (SpeechBrain), **también local**: la huella de voz es biométrica y no sale de la empresa |
| Clasificador de relevancia | Modelo pequeño vía LM Studio / llama.cpp (API compatible OpenAI) o clasificador por embeddings | Claude Haiku |
| Razonamiento | Modelo local (tipo Qwen ~30B cuantizado) vía LM Studio / MLX | Claude Sonnet (Haiku para preguntas sencillas) |
| TTS | Voces Piper ejecutadas con **sherpa-onnx** (Apache 2.0, evitamos la GPL de piper1-gpl) | ElevenLabs TTS en streaming |

Los modelos de audio locales (Whisper, ECAPA, sherpa-onnx) pueden vivir en microservicios Python separados; NestJS los orquesta por NATS o HTTP. Propón la opción más simple y justifícala.

## Seguridad y reglas no negociables
- Ninguna operación con side effects se ejecuta sin la confirmación programática existente. El modelo nunca genera ni valida esa confirmación.
- Lo que transcribe el sistema es entrada no confiable: aplícale las mismas defensas frente a prompt injection que al texto escrito.
- Si la verificación del hablante falla o es dudosa, el asistente puede responder preguntas pero no iniciar operaciones.
- Claves de API solo en servidor, nunca en el front.
- En perfil servicio, a la nube solo va texto (Anthropic) y audio de voz (ElevenLabs); nunca huellas de voz.

## Métricas (necesarias para el piloto y el cálculo de ROI)
Registra desde el primer día, por sesión y por pieza:
- Latencia de cada etapa (VAD → STT → clasificador → razonamiento → TTS) y latencia total hasta el primer audio de respuesta.
- Minutos de audio transcritos, caracteres sintetizados y tokens consumidos (para estimar coste por usuario y mes).
- Frases descartadas por el clasificador, fallos de verificación del hablante, operaciones confirmadas y canceladas.

## Pruebas
- Batería de tests de contrato común: cada adaptador de un mismo puerto debe pasar los mismos tests.
- Conjunto de audios de prueba en español (oficina y almacén con ruido) para comparar precisión y latencia entre perfiles.
- Casos de frases ajenas al asistente ("bájate de ahí", conversación entre compañeros) que deben descartarse.

## Cómo quiero que trabajes
1. **Empieza en modo plan.** No escribas código hasta que apruebe el plan.
2. **Verifica en la documentación actual** las APIs, SDKs, modelos y licencias de ElevenLabs, Anthropic, vad-web, openWakeWord, whisper.cpp / mlx-whisper, SpeechBrain y sherpa-onnx. No te fíes de lo que recuerdes: cambian a menudo. No metas precios en el código.
3. Propón un plan por fases, por ejemplo:
   - Fase 1: puertos, gateway WebSocket y front con VAD y activación manual (sin wake word), con perfil servicio.
   - Fase 2: adaptadores locales en el Mac.
   - Fase 3: verificación del hablante y clasificador de relevancia.
   - Fase 4: wake word "Aurora" (incluye entrenar el modelo con el notebook de openWakeWord).
   - Fase 5: métricas y batería de pruebas comparativa.
4. Para cada fase indica: ficheros y módulos afectados, dependencias nuevas con su licencia, riesgos y cómo probarla.
5. Si algo de este documento choca con lo que encuentres en el código existente, pregúntame antes de decidir.
