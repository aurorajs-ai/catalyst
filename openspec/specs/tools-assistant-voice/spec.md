# tools-assistant-voice Specification

## Purpose

The voice channel of the help-center assistant: a person speaks the question and hears the answer, while
the assistant keeps exactly the capabilities of the text chat. It defines the listening modes, the
session, the speech ports and their providers, and the authorization of the socket transport.

## Requirements

### Requirement: The voice channel is offered only with the assistant on and a listening mode enabled

The chat SHALL offer the voice button only when the assistant switch is on and at least one listening
mode is enabled. Each mode SHALL be enabled by its own `tools` key-value, `tools.assistant.isPushToTalkEnabled`
and `tools.assistant.isHandsFreeEnabled`; any value other than `true` SHALL mean off. The framework SHALL
infer nothing: a mode is on only when its own key says so.

#### Scenario: Both modes are off

- **WHEN** the assistant is on and both mode keys are not `true`
- **THEN** the chat shows no voice button

#### Scenario: The assistant is off

- **WHEN** the assistant switch is off and a mode key is `true`
- **THEN** the chat shows no voice button

#### Scenario: A mode key holds a value that is not true

- **WHEN** a mode key holds `"yes"`, `1` or is empty
- **THEN** that mode is treated as off

### Requirement: The chat offers exactly the enabled modes

The chat SHALL show one button at the bottom-right of the input box. With the text area empty and at
least one mode enabled it is the voice button (waves icon); once the user has typed text it is the send
button (arrow icon); with no mode enabled it is the send button. The voice button's gesture chooses the mode: a click (released before 300 ms)
opens a hands-free session and a press held 300 ms opens a push-to-talk session. A gesture whose mode is
not enabled SHALL open no session and the chat SHALL hint the gesture of the enabled mode. The assistant
status SHALL expose the two mode flags so the chat decides without holding the key-value permission.

#### Scenario: Both modes are enabled

- **WHEN** both mode keys are `true`
- **THEN** a click on the voice button opens a hands-free session, a press held 300 ms opens a push-to-talk session, and no mode selector appears

#### Scenario: Only one mode is enabled

- **WHEN** only `tools.assistant.isHandsFreeEnabled` is `true` and the user holds the voice button
- **THEN** no session opens and the chat hints to click for hands-free

#### Scenario: Only push-to-talk is enabled

- **WHEN** only `tools.assistant.isPushToTalkEnabled` is `true` and the user clicks the voice button
- **THEN** no session opens and the chat hints to hold the button to speak

#### Scenario: The status carries the flags

- **WHEN** the chat asks for the assistant status
- **THEN** the response includes both mode flags in addition to the availability flag, and no existing field changes

### Requirement: The session shows its phase in a pill and a level indicator

While a session is open the voice button SHALL become a pill with a level indicator and a label. While the
channel opens the label is «Cancel» and the waves shrink into three dots; once ready the label is «Stop»
and the three dots remain. While the user can be heard (hands-free listening, push-to-talk recording) the
dots SHALL grow into vertical bars that follow the microphone level, measured on the session's own stream,
and return to dots in pauses. With `prefers-reduced-motion` only dots are drawn. The text area placeholder
SHALL show the phase during a session and the normal placeholder otherwise. There SHALL be no separate
Stop button or state badge.

#### Scenario: Opening shows Cancel

- **WHEN** a session is `connecting` or `requesting-mic`
- **THEN** the pill reads «Cancel», the waves shrink into dots and the placeholder reads «Connecting...» (or the microphone permission wait)

#### Scenario: Ready shows Stop

- **WHEN** the session reaches `listening`
- **THEN** the pill label changes to «Stop» and the placeholder reads «Listening...»

#### Scenario: Bars follow the voice

- **WHEN** the user speaks while the session is listening (push-to-talk: while recording)
- **THEN** the dots grow into bars of 5 to 16 px following the microphone level, and return to dots when the user stops

#### Scenario: Teardown releases the meter

- **WHEN** the session ends or the microphone is released
- **THEN** the animation loop stops and the audio context used for the level is closed

### Requirement: The voice session is opened and closed manually

A voice session SHALL open only when the user presses the voice button. A hands-free session SHALL stay open
until the user clicks the pill (its Stop), the connection ends, the server ends it or the chat is collapsed,
hidden or destroyed; a push-to-talk session lasts one exchange. There SHALL be no wake word and no automatic
closing by silence. Audio SHALL leave the browser only while a session is open.

#### Scenario: Opening a session

- **WHEN** the user presses the voice button
- **THEN** the chat connects, asks for the microphone and shows the pill meanwhile, and the text area placeholder tells the phase («Connecting...», the microphone permission wait, then «Listening...»)

#### Scenario: Silence does not close the session

- **WHEN** a session stays open with nobody speaking
- **THEN** a hands-free session stays open until the user clicks the pill

#### Scenario: Stop from any state

- **WHEN** the user clicks the pill while listening, processing or speaking
- **THEN** the microphone is released, playback stops and the session closes

#### Scenario: Cancel while the channel opens

- **WHEN** the user clicks the pill, labelled «Cancel», while the channel is connecting or waiting for the microphone permission
- **THEN** the session closes, the socket and any late-granted microphone are released and the button shows the waves again

#### Scenario: The chat is collapsed, hidden or destroyed

- **WHEN** a voice session is open and the chat is collapsed, hidden by a guided tour or leaves the page
- **THEN** the session closes and the microphone and the socket are released, since the Stop control lives in the chat

### Requirement: Push-to-talk is one exchange per hold

In push-to-talk the chat SHALL open the voice channel when the user holds the speak button, record only
while the button is held, release the microphone and send the recorded phrase when the user releases it,
and close the session by itself when the exchange ends. The pill is the held control; it SHALL need no click to stop a recording, and a click on it while the answer is processed or spoken SHALL stop the session. An answer whose audio was stopped SHALL still appear in the chat once its turn is stored.

#### Scenario: Hold and release

- **WHEN** the user holds the button, speaks and releases it
- **THEN** the microphone is released at once, exactly one phrase is sent with what was recorded while held, and the transcript and the spoken answer follow

#### Scenario: Click on the pill while the answer is processed or spoken

- **WHEN** the user clicks the pill (released before 300 ms) in push-to-talk while the state is processing or speaking
- **THEN** playback stops at once, nothing more of that answer is spoken, the state goes back to idle, and the chat shows the answer when its turn is stored

#### Scenario: The exchange ends

- **WHEN** the spoken answer finishes, or the turn ends with an error, an empty transcript or no answer
- **THEN** the session closes by itself and the state goes back to idle

#### Scenario: Released before the session is ready

- **WHEN** the user holds the button and releases it before the channel is listening
- **THEN** nothing is sent and the session closes

#### Scenario: Nothing was recorded

- **WHEN** the user releases the button and no audio was recorded
- **THEN** nothing is sent and the session closes

#### Scenario: A new hold during the answer

- **WHEN** the user holds the button again while the answer is being processed or spoken
- **THEN** the audio is cut, nothing more of that answer is spoken, a new exchange starts, and the earlier answer still appears in the chat once stored

#### Scenario: The pill is the held control

- **WHEN** a push-to-talk exchange is in progress
- **THEN** the chat shows the pill, which keeps the hold and release handlers, and no separate Stop button

### Requirement: Hands-free sends each phrase at its natural pause

In hands-free the chat SHALL detect the start and end of each phrase in the browser and send each phrase
at its pause. It SHALL keep listening while the assistant processes and speaks: confirmed speech of the
user SHALL stop playback at once and cancel the speech of the current turn (barge-in), and the new phrase
SHALL be sent when it ends, once the previous turn is stored. A sound too short to be confirmed speech
SHALL not stop playback. Implements the barge-in case of the rule that replaces BR-TOOLS-ASSISTANT-USAGE-007.

#### Scenario: A phrase ends

- **WHEN** the user finishes a phrase in hands-free while nothing is being answered
- **THEN** the phrase is sent

#### Scenario: Speech while the assistant answers

- **WHEN** the assistant is speaking in hands-free and the browser confirms speech of the user
- **THEN** playback stops at once, the server is told to cancel the speech of that turn, and the phrase is sent when it ends, once that turn is stored

#### Scenario: The user speaks while the answer is being prepared

- **WHEN** the user's speech is confirmed while the turn is still processing and no audio has played yet
- **THEN** no audio of that turn is played, and the new phrase is sent after that turn is stored

#### Scenario: A short noise during the answer

- **WHEN** a cough or a knock is detected while the assistant speaks but the browser does not confirm it as speech
- **THEN** playback continues

#### Scenario: The assistant's own voice

- **WHEN** the assistant speaks through the speakers with no headset and the user is silent
- **THEN** the playback is not detected as the user's speech and the answer is not interrupted

#### Scenario: The answer ends

- **WHEN** the spoken answer finishes without interruption
- **THEN** the session is listening for the next phrase

### Requirement: The voice socket authenticates the handshake like the dashboard socket

The voice socket SHALL accept a connection with one of two credentials: an access token given in the
handshake auth or in the `Authorization: Bearer` header, or the cookie of a live browser session. A missing,
invalid, expired or revoked credential SHALL be refused with `unauthorized`. The cookie is an ambient
credential, so a handshake that uses it SHALL also carry an `Origin` in `APP_CORS_ORIGIN` and the current
identity key in the handshake auth; otherwise it SHALL be refused with `unauthorized`. A handshake with a
token does not depend on an origin check. The backend renews the tokens of the session before it decides; when it cannot renew them, it SHALL refuse the
handshake with `unauthorized` and keep the session.

#### Scenario: No token

- **WHEN** a client connects without a token and without a session cookie
- **THEN** the handshake is refused with `unauthorized`

#### Scenario: Expired token on the client

- **WHEN** the chat opens a voice session after the access token of the browser session expired while the user was idle
- **THEN** the backend renews it and the connection is accepted at the first attempt

#### Scenario: Revoked token

- **WHEN** a client connects with a token that was revoked or with the cookie of an ended session
- **THEN** the handshake is refused with `unauthorized`

#### Scenario: Handshake from another site

- **WHEN** a page on another site opens the socket and the browser sends the session cookie
- **THEN** the handshake is refused with `unauthorized`, also when it has no `Origin` header

### Requirement: The voice socket requires the ask permission and an enabled channel

The voice socket SHALL additionally require the account of the token to hold `tools.assistant.ask`, the
assistant switch on and at least one mode key `true`. No new permission SHALL exist.

#### Scenario: Account without the permission

- **WHEN** a client with a live token that lacks `tools.assistant.ask` connects
- **THEN** the handshake is refused

#### Scenario: Assistant off

- **WHEN** a client with the permission connects while the assistant switch is off
- **THEN** the handshake is refused

#### Scenario: Both modes off

- **WHEN** a client with the permission connects while both mode keys are not `true`
- **THEN** the handshake is refused

### Requirement: Every voice message re-checks the token, the permission and the voice switches

Every message received on an open session SHALL re-assert that the credential of the handshake is still live and the
account still holds `tools.assistant.ask`, and that `tools.assistant.isEnabled` plus at least one mode key
are still `true`. For a browser session, live means that the session did not end and keeps the identity key of
the handshake; a renewal of its tokens does not end the voice session. When the credential or the permission check fails, the server SHALL emit `voice:session-ended`
with reason `unauthorized` and disconnect; when the switches are off, or the tokens of the
browser session cannot be renewed at that moment, with reason `unavailable`. In both
cases it SHALL process nothing of that message.

#### Scenario: Token revoked mid-session

- **WHEN** the token is revoked while a session is open and the client sends a phrase
- **THEN** the server emits `voice:session-ended` with reason `unauthorized`, disconnects and calls no speech provider and no model

#### Scenario: Permission removed mid-session

- **WHEN** the account loses `tools.assistant.ask` while a session is open and the client sends a message
- **THEN** the session ends with reason `unauthorized`

#### Scenario: Voice switched off mid-session

- **WHEN** `tools.assistant.isEnabled` or both mode keys are turned off while a session is open and the client sends a phrase
- **THEN** the server emits `voice:session-ended` with reason `unavailable`, disconnects and calls no speech provider and no model

#### Scenario: Token renewed mid-session

- **WHEN** the backend renews the tokens of the browser session while a voice session is open
- **THEN** the next voice message is processed

#### Scenario: Identity changed mid-session

- **WHEN** the browser session starts or ends an impersonation while a voice session is open and the client sends a phrase
- **THEN** the voice session ends with reason `unauthorized` and nothing of that message is processed

### Requirement: A phrase has bounded size and one request is in flight

A phrase SHALL be at most 30 seconds of audio. An empty phrase, one of odd byte length or one over the
limit SHALL be rejected with an error code and never truncated. A socket SHALL have at most one voice
turn in flight, from the phrase until its turn is stored or fails; a second phrase SHALL be rejected with
an error code. A request to cancel the speech of the current turn SHALL be accepted while a turn is in
flight and SHALL not count as a second request.

#### Scenario: Oversized phrase

- **WHEN** the client sends more than 30 seconds of audio
- **THEN** the server answers `voice:error` with a code and calls no provider

#### Scenario: The client caps the phrase before sending

- **WHEN** a recorded phrase reaches 30 seconds on the client
- **THEN** nothing is sent and the chat shows the phrase-too-long message; push-to-talk closes the session, hands-free keeps listening

#### Scenario: Malformed phrase

- **WHEN** the client sends an empty phrase or one with an odd number of bytes
- **THEN** the server answers `voice:error` with a code and calls no provider

#### Scenario: A second request while one is running

- **WHEN** the client sends a phrase while another turn is still being processed
- **THEN** the second is rejected with a code and the first is not affected

#### Scenario: Cancel during a turn

- **WHEN** the client asks to cancel the speech while a turn is in flight
- **THEN** the request is accepted and the turn keeps running to its stored end

### Requirement: The transcript is shown before it is asked

For each phrase the server SHALL return its final transcript to the client before it searches the manual
or calls the model, and the chat SHALL show it as the user's message. A transcript that is empty SHALL ask
nothing and the session SHALL go back to listening. The transcript is untrusted input, like typed text.
Implements the transcript case of the rule that replaces BR-TOOLS-ASSISTANT-USAGE-008.

#### Scenario: An earlier question is still being answered

- **WHEN** a phrase ends while an earlier question of the chat is still pending
- **THEN** the phrase is sent once the earlier question settles, and only the answer to the spoken question is read aloud

#### Scenario: A phrase is transcribed

- **WHEN** the server transcribes a phrase
- **THEN** it emits `voice:transcript` with the text before any manual search or model call, and the chat shows it as the user's message

#### Scenario: Nothing was understood

- **WHEN** the transcript is empty
- **THEN** no manual search and no model call happen, nothing is billed, and the session returns to listening

### Requirement: A spoken question takes the same path as a typed one

The transcript SHALL be asked with the same validation steps as a typed question: the same defenses, the
same quota, the same filtering of citations, actions, form writes and focus, and the same stored turn. The
server SHALL run these steps for the voice turn with the context the chat sends with the phrase. Voice
SHALL add no capability: the assistant SHALL still never save, submit, create, edit or delete, and
actions and citations SHALL stay buttons of the chat.

#### Scenario: Quota reached

- **WHEN** a transcribed question exceeds the account limit
- **THEN** it is refused exactly like the same typed question, before any model call

#### Scenario: A spoken request to save

- **WHEN** the user says «save the form»
- **THEN** the assistant behaves as for the typed request and nothing is saved or submitted

#### Scenario: Same filtering as the chat

- **WHEN** the model chooses an action that the sections did not offer, or a form write for a field absent from the snapshot
- **THEN** the stored voice turn drops it exactly as the typed path does

### Requirement: Voice errors carry a code and never provider text

Every failure of a speech step SHALL reach the client as `voice:error` with a code the chat translates. No
message, key or provider text SHALL reach the browser, and a failed step SHALL end that turn without
closing the session.

#### Scenario: The speech provider fails

- **WHEN** the speech-to-text provider fails
- **THEN** the client receives `voice:error` with a code, the text of the provider appears nowhere in the response, and the session stays open

### Requirement: Speech to text is a neutral port of one phrase

The backend SHALL reach speech to text through a neutral port: one whole phrase of PCM16 little-endian
mono 16 kHz audio and a language in, its final transcript out, empty when nothing was understood. The
port SHALL expose no partial transcripts and no provider type.

#### Scenario: A phrase is transcribed

- **WHEN** an adapter receives a valid phrase
- **THEN** it returns the final transcript text

#### Scenario: Empty audio

- **WHEN** an adapter receives an empty phrase
- **THEN** it returns an empty transcript or a voice error, never provider text

### Requirement: Text to speech is a neutral port of PCM16 24 kHz chunks

The backend SHALL reach text to speech through a neutral port: text and a language in, a stream of PCM16
little-endian mono 24 kHz chunks out, whatever the provider's native format. Every chunk SHALL have an
even byte length.

#### Scenario: A text is synthesized

- **WHEN** an adapter synthesizes a text
- **THEN** it yields chunks of PCM16 mono 24 kHz audio of even length

#### Scenario: A provider with another sample rate

- **WHEN** a provider produces audio at another rate
- **THEN** its adapter resamples it to 24 kHz before yielding

### Requirement: Each speech piece is bound independently in the composition root

The installation SHALL bind speech to text, text to speech and the model each to one adapter in
`@config/`, by code, without a runtime profile switch. Mixing providers per piece SHALL be a change of
bindings only. A provider adapter SHALL not be loaded at boot while it is not bound.

#### Scenario: Mixed providers

- **WHEN** an installation binds a local speech to text and the cloud model
- **THEN** only the composition point changes

#### Scenario: Unbound provider

- **WHEN** the backend boots with the local speech adapter not bound
- **THEN** its native binding is not loaded

### Requirement: The ElevenLabs adapters take the key from the environment and the voice from key-value

The ElevenLabs adapters SHALL read their key from `ELEVENLABS_API_KEY` on every call, never at boot and
never logged, and the voice from the `tools.assistant.voiceId` key-value. A missing or blank key SHALL
make the call a voice error naming the variable, with no provider call. The voice key SHALL seed empty and
an operator value SHALL survive later seeding.

#### Scenario: Key not configured

- **WHEN** the variable is missing or blank and a phrase arrives
- **THEN** the call fails as a voice error naming the variable and no provider is called

#### Scenario: Boot without the key

- **WHEN** the backend boots without the variable and no voice session is used
- **THEN** it boots normally

#### Scenario: Operator value survives

- **WHEN** the seeder runs again after an administrator set the voice id
- **THEN** the administrator's value is kept

### Requirement: Every adapter of a speech port passes the same contract battery

Every adapter of a speech port SHALL pass a shared battery of behavior tests, run in the regular test
suite with the transport faked: accepted format, empty input, provider failure mapped to a voice error
without provider text, missing configuration and, for text to speech, PCM16 24 kHz chunks of even length.

#### Scenario: A new adapter

- **WHEN** an adapter is added to a speech port
- **THEN** it passes the battery of its port before it is bound

#### Scenario: Provider failure

- **WHEN** the faked transport of any adapter fails
- **THEN** the adapter raises a voice error that carries no provider text

### Requirement: The local profile runs the whole voice turn offline

With the three ports bound to local adapters, a voice turn SHALL run without network access: the local
speech to text and text to speech SHALL run in the backend process, and the local model adapter SHALL
reach a server on the installation's own host. Model files and the server URL SHALL come from the
environment, and the speech engines SHALL load on first use and be reused.

#### Scenario: Offline turn

- **WHEN** the three ports are bound locally and there is no internet access
- **THEN** a spoken question is transcribed, answered and spoken

#### Scenario: Model files not configured

- **WHEN** a local speech adapter is used without its model path configured
- **THEN** the call fails as a voice error naming the variable

#### Scenario: Engine reuse

- **WHEN** a second phrase is transcribed
- **THEN** the recognizer created for the first is reused

### Requirement: The voice phrase carries the context of a typed question

Each phrase SHALL carry the context the chat sends with a typed question, taken when the phrase is sent:
the conversation id, the route of the screen on display, the language, the form snapshot when a form is
open and the screen context when the screen publishes one. The server SHALL search the manual with that
route and the permissions of the token account, never with permissions from the payload.

#### Scenario: A phrase from an open form

- **WHEN** the user speaks a phrase with a form open on a screen that publishes context
- **THEN** the phrase carries the form snapshot and the screen context, filtered and masked like a typed question (BR-TOOLS-ASSISTANT-USAGE-005, BR-TOOLS-ASSISTANT-USAGE-006)

#### Scenario: An invalid screen context

- **WHEN** the phrase carries a screen context that does not match the closed vocabulary
- **THEN** the voice turn is refused with a code before the quota and the model, and nothing is stored

#### Scenario: The account comes from the token

- **WHEN** a phrase payload names another account or other permissions
- **THEN** the server ignores them and uses the account and permissions of the handshake token

### Requirement: The voice channel asks the model for an answer written for the ear

A question asked by voice SHALL tell the model that the answer will be heard: short, no lists, no tables,
no section ids or citations read aloud, spoken tone. The chat SHALL show the same answer text that is
spoken. A typed question SHALL be asked exactly as before. The voice instruction SHALL travel outside the
fixed system prompt, so both channels share the same cacheable prefix.

#### Scenario: A spoken question

- **WHEN** the user asks by voice how to create a custom field
- **THEN** the answer is a few spoken-style sentences without a list or a table, and the chat shows that same text with its citations as buttons

#### Scenario: A typed question

- **WHEN** the user types the same question
- **THEN** the request to the model carries no voice instruction and the answer keeps its written form

#### Scenario: Same prefix for both channels

- **WHEN** a typed and a spoken question are sent to the model
- **THEN** their system prompts are identical

### Requirement: The spoken answer streams sentence by sentence

The server SHALL ask the model in streaming mode and SHALL synthesize the answer one sentence at a time,
starting as soon as the first sentence of `answer` is complete, and stream its audio before the model
answer ends. The client SHALL play the sentences in order without audible gaps and SHALL end the turn's
playback exactly once, after the last sentence.

#### Scenario: First audio before the full answer

- **WHEN** the model produces an answer of several sentences
- **THEN** the first audio chunk reaches the client before the model answer is complete

#### Scenario: Sentences play back to back

- **WHEN** the audio of several sentences arrives
- **THEN** the client plays them in order, without overlap and without gaps between them

#### Scenario: One end per turn

- **WHEN** the audio of the last sentence has been sent
- **THEN** the server emits `voice:audio-end` once for the turn, and the client finishes the turn once its playback ends

#### Scenario: Numbers split across a sentence boundary

- **WHEN** the answer contains a decimal number, a time or an abbreviation with a period
- **THEN** the sentence splitter does not cut it, and a local voice reads it correctly within its sentence

#### Scenario: The speech provider fails mid-turn

- **WHEN** the speech provider fails while the turn is being spoken
- **THEN** the audio stops and `voice:audio-end` is still emitted once, the turn is stored and emitted as `voice:turn` carrying the speech-failure flag, no `voice:error` follows, and the chat shows the answer together with the voice-failed message, with no provider text

### Requirement: The server speaks only the answer its own model call produced

The server SHALL synthesize only the `answer` text produced by its own model call for the current voice
turn of the token account. The socket SHALL accept no text and no turn id to speak. Citations and actions
SHALL never be spoken or executed by voice. Implements the rule that replaces BR-TOOLS-ASSISTANT-USAGE-009.

#### Scenario: No text from the client is spoken

- **WHEN** a client sends a message with text to speak or a turn id to speak
- **THEN** the server synthesizes nothing from it: a message name it does not handle is dropped, and extra fields of `voice:phrase` are ignored

#### Scenario: Only the answer is spoken

- **WHEN** the model answer carries citations and actions
- **THEN** only the `answer` text is synthesized

#### Scenario: A model answer that fails validation

- **WHEN** the streamed answer ends as a provider error (it cannot be parsed or the coverage is unknown)
- **THEN** the turn ends with `voice:error`, no `voice:turn` is emitted, the usage already spent is recorded, and audio already played is not repeated

### Requirement: Barge-in cuts only the audio of the turn

A request to cancel the speech SHALL stop the synthesis and the audio of the current turn only. The model
call SHALL finish, its usage SHALL be recorded and the turn SHALL be stored whole, so the chat shows the
full answer and the next question has it as context.

#### Scenario: Interrupted answer is stored whole

- **WHEN** the user interrupts the assistant after the first sentence
- **THEN** no more audio of that turn is sent, the turn is stored with the full answer, and the chat shows the full answer

#### Scenario: The next question sees the interrupted turn

- **WHEN** the user asks a new question after interrupting
- **THEN** the model receives the interrupted turn among the previous turns

#### Scenario: The session closes during a turn

- **WHEN** the socket closes while a turn is running
- **THEN** the server stops the speech, finishes the model call, records its usage and stores the turn

### Requirement: The chat renders the stored voice turn

When the voice turn is stored, the server SHALL emit it to the client with its turn id, answer, coverage,
citations, actions, form writes and focus, filtered as for a typed question. The chat SHALL add it as the
assistant message and SHALL apply form writes and focus only against the form the phrase was sent from,
as for a typed question. Stopping the session during a turn SHALL not lose that message.

#### Scenario: The turn arrives

- **WHEN** the server stores the voice turn
- **THEN** it emits `voice:turn` and the chat shows the answer with its citation and action buttons

#### Scenario: The form changed meanwhile

- **WHEN** the turn arrives after the user closed or changed the form the phrase was sent from
- **THEN** the chat shows only the text, with no write, focus or announcement (BR-TOOLS-ASSISTANT-USAGE-005)

#### Scenario: Stop before the turn is stored

- **WHEN** the user clicks Stop while the turn is processing or speaking
- **THEN** the microphone and playback are released at once, and the chat still shows the answer when its turn is stored

### Requirement: A refused voice question reaches the chat as a code

A voice turn refused by a validation step SHALL reach the client as `voice:error` with a code the
chat translates, one per refusal of the typed path (assistant off, agent limit, account limit,
question too long, invalid input, invalid screen context, provider failure, turn not stored). No
provider text, key, question or answer SHALL appear in the error, and the session SHALL stay open in
hands-free.

#### Scenario: Account limit by voice

- **WHEN** a voice turn is refused by the account limit
- **THEN** the client receives `voice:error` with the account-limit code, the chat shows the same
  translated message as for a typed question, and hands-free keeps listening

#### Scenario: The model provider fails

- **WHEN** the model provider fails during a voice turn
- **THEN** the client receives `voice:error` with the provider code and no provider text
