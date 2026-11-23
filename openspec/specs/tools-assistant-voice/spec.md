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
and close the session by itself when the exchange ends. The pill is the held control; it SHALL need no click to stop a recording, and a click on it while the answer is processed or spoken SHALL stop the session.

#### Scenario: Hold and release

- **WHEN** the user holds the button, speaks and releases it
- **THEN** the microphone is released at once, exactly one phrase is sent with what was recorded while held, and the transcript and the spoken answer follow

#### Scenario: Click on the pill while the answer is processed or spoken

- **WHEN** the user clicks the pill (released before 300 ms) in push-to-talk while the state is processing or speaking
- **THEN** playback stops at once, the pending answer is discarded, the channel closes and the state goes back to idle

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
- **THEN** the audio is cut, the pending answer is discarded and a new exchange starts

#### Scenario: The pill is the held control

- **WHEN** a push-to-talk exchange is in progress
- **THEN** the chat shows the pill, which keeps the hold and release handlers, and no separate Stop button

### Requirement: Hands-free sends each phrase at its natural pause

In hands-free the chat SHALL detect the start and end of each phrase in the browser and send each phrase
at its pause. It SHALL stop listening from the end of a phrase until the spoken answer finishes, so a
phrase said meanwhile is neither queued nor sent, and SHALL then resume listening.

#### Scenario: A phrase ends

- **WHEN** the user finishes a phrase in hands-free
- **THEN** the phrase is sent and listening pauses

#### Scenario: Speech while the assistant answers

- **WHEN** the user speaks while the assistant is processing or speaking
- **THEN** that speech is not sent and no phrase is queued

#### Scenario: The answer ends

- **WHEN** the spoken answer finishes
- **THEN** listening resumes

### Requirement: The voice socket authenticates the handshake like the dashboard socket

The voice socket SHALL accept a connection only with an access token, given in the handshake auth or in
the `Authorization: Bearer` header, that verifies and is still live. A missing, invalid, expired or
revoked token SHALL be refused with `unauthorized`. The access token is the only credential of the
socket (no cookie or other ambient credential), so the socket does not depend on an origin check.

#### Scenario: No token

- **WHEN** a client connects without a token
- **THEN** the handshake is refused with `unauthorized`

#### Scenario: Expired token on the client

- **WHEN** the chat opens a session after the stored access token expired while the user was idle
- **THEN** the client refreshes the session through the application's session recovery and retries the connection once with the new token only when recovery answers to retry; otherwise the `unauthorized` refusal is shown, and a failed refresh also signs the user out to the sign-in page

#### Scenario: Revoked token

- **WHEN** a client connects with a token that was revoked
- **THEN** the handshake is refused with `unauthorized`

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

Every message received on an open session SHALL re-assert that the handshake token is still live and the
account still holds `tools.assistant.ask`, and that `tools.assistant.isEnabled` plus at least one mode key
are still `true`. When the token or the permission check fails, the server SHALL emit `voice:session-ended`
with reason `unauthorized` and disconnect; when the switches are off, with reason `unavailable`. In both
cases it SHALL process nothing of that message.

#### Scenario: Token revoked mid-session

- **WHEN** the token is revoked while a session is open and the client sends a phrase
- **THEN** the server emits `voice:session-ended` with reason `unauthorized`, disconnects and calls no speech provider

#### Scenario: Permission removed mid-session

- **WHEN** the account loses `tools.assistant.ask` while a session is open and the client sends a message
- **THEN** the session ends with reason `unauthorized`

#### Scenario: Voice switched off mid-session

- **WHEN** `tools.assistant.isEnabled` or both mode keys are turned off while a session is open and the client sends a phrase or a speak request
- **THEN** the server emits `voice:session-ended` with reason `unavailable`, disconnects and calls no speech provider

### Requirement: A phrase has bounded size and one request is in flight

A phrase SHALL be at most 30 seconds of audio. An empty phrase, one of odd byte length or one over the
limit SHALL be rejected with an error code and never truncated. A socket SHALL have at most one phrase or
speak request in flight; a second SHALL be rejected with an error code.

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

- **WHEN** the client sends a phrase while another is still being processed
- **THEN** the second is rejected with a code and the first is not affected

### Requirement: The transcript is shown before it is asked

For each phrase the server SHALL return its final transcript to the client before anything else happens,
and the chat SHALL show it as the user's message before asking. A transcript that is empty SHALL ask
nothing and the session SHALL go back to listening. The transcript is untrusted input, like typed text.

#### Scenario: An earlier question is still being answered

- **WHEN** a transcript arrives while an earlier question of the chat is still pending
- **THEN** the spoken question waits for it, is asked once it settles, and only the answer to the spoken question is read aloud

#### Scenario: A phrase is transcribed

- **WHEN** the server transcribes a phrase
- **THEN** it emits `voice:transcript` with the text and the chat shows it as the user's message before the question is sent

#### Scenario: Nothing was understood

- **WHEN** the transcript is empty
- **THEN** no question is asked and the session returns to listening

### Requirement: A spoken question takes the same path as a typed one

The transcript SHALL be asked through the existing text path of the assistant, with the same defenses, the
same quota and the same stored turn. Voice SHALL add no ask path, no server-side orchestration and no
capability: the assistant SHALL still never save, submit, create, edit or delete, and actions and citations
SHALL stay buttons of the chat.

#### Scenario: Quota reached

- **WHEN** a transcribed question exceeds the account limit
- **THEN** it is refused exactly like the same typed question

#### Scenario: A spoken request to save

- **WHEN** the user says «save the form»
- **THEN** the assistant behaves as for the typed request and nothing is saved or submitted

### Requirement: The spoken answer is the stored turn of the token account

When the answer arrives, the chat SHALL ask the server to speak it by the id of the stored turn. The
server SHALL read that turn filtered by its id AND the account of the token, synthesize only its `answer`
text and stream the audio, then signal the end. An unknown turn or one of another account SHALL be
answered with a not-found code and no audio. The socket SHALL never synthesize free text.

#### Scenario: Speaking an own turn

- **WHEN** the client asks to speak the id of a turn of its own account
- **THEN** the server streams audio of that turn's answer and then emits `voice:audio-end`

#### Scenario: Speaking a foreign turn

- **WHEN** the client asks to speak the id of a turn of another account
- **THEN** the server emits `voice:error` with a not-found code and sends no audio

#### Scenario: Only the answer is spoken

- **WHEN** the turn has citations and actions
- **THEN** only the answer text is synthesized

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
