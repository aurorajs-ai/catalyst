# Spec Delta

## MODIFIED Requirements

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

### Requirement: Every voice message re-checks the token, the permission and the voice switches

Every message received on an open session SHALL re-assert that the handshake token is still live and the
account still holds `tools.assistant.ask`, and that `tools.assistant.isEnabled` plus at least one mode key
are still `true`. When the token or the permission check fails, the server SHALL emit `voice:session-ended`
with reason `unauthorized` and disconnect; when the switches are off, with reason `unavailable`. In both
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

## ADDED Requirements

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

A voice turn refused by a validation step SHALL reach the client as `voice:error` with a code the chat
translates, one per refusal of the typed path (assistant off, global cap, account limit, question too
long, invalid input, invalid screen context, provider failure, turn not stored). No provider text, key,
question or answer SHALL appear in the error, and the session SHALL stay open in hands-free.

#### Scenario: Account limit by voice

- **WHEN** a voice turn is refused by the account limit
- **THEN** the client receives `voice:error` with the account-limit code, the chat shows the same translated message as for a typed question, and hands-free keeps listening

#### Scenario: The model provider fails

- **WHEN** the model provider fails during a voice turn
- **THEN** the client receives `voice:error` with the provider code and no provider text

## REMOVED Requirements

### Requirement: The spoken answer is the stored turn of the token account

**Reason**: The server now orchestrates the voice turn and speaks the answer of its own model call as it
streams; there is no stored turn to look up by id before speaking, and `voice:speak` is removed. The
guarantee that the socket never synthesizes free text moves to «The server speaks only the answer its
own model call produced».
**Migration**: The client no longer sends `voice:speak { turnId }`; it receives the audio of the turn it
asked by phrase and the stored turn in `voice:turn`.
