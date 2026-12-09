# Assistant

The assistant answers your questions about the application from the user manual and can take you to the screen where what you ask about is done. It appears on every screen when your account has access to it.

## Open the assistant

Press the round button in the bottom right corner (**Open the assistant**). A floating chat opens: the screen behind it stays available, so you can read and work at the same time.

- Press **Minimize the assistant** to reduce it to the button. The conversation is kept.
- Press **New conversation** to start over.
- While a guided tour runs, the chat is hidden and comes back when the tour ends.

If you do not see the button, your account has no access to the assistant or it is not enabled in your application.

## Ask a question

1. Type your question in **Ask a question**. `Shift + Enter` adds a line break.
2. Press **Send question** (the arrow at the bottom-right of the field, which appears as you type) or `Enter`.

While it prepares the answer, the chat shows what it is doing: **Reading the manual**, **Writing the answer**. When the chat is empty, you can also press one of the example questions, such as **What can I do on this screen?**.

The answer is based on the manual and, on screens that allow it, on the data the open screen shows at that moment, never on other records. Below it, **In the manual:** lists the sections it relies on: press them to read them in the help panel. An answer based only on what the screen shows cites no sections. If neither the manual nor the screen covers what you ask, the assistant tells you so instead of making up an answer.

To rate an answer, press **Useful** or **Not useful**. With **Not useful** you are asked **What went wrong?** and you choose **Missing information**, **Incorrect** or **Unclear**.

Each account has a monthly usage limit for the assistant. If you reach it, the application tells you and you can ask again next month.

## Use the actions it offers

When your question is solved by going to a screen, the answer includes an action, with its title and a button:

- **Go to the screen** takes you to that screen. If the action is to create something, it also opens the empty creation form.
- **With a guide**, when shown, does the same and starts the guided tour of the screen. It is optional: the main button never starts it.

The assistant only offers screens your account can open. Nothing runs by itself: the action is carried out when you press the button.

### Preselected options

If you ask, for example, how to create something of a specific type, the assistant can open the form with that type already chosen. Below the answer, one line appears for each field filled in, in the format **Field: value**. Only fixed-option fields are preselected (a list of values or a yes/no); texts and related records are filled in by you. You can change any preselected value.

The assistant never saves for you. Review the form and press **Create** or **Save** yourself, as explained in [Forms](/manual/general.03-formularios).

## Ask with a form open

With a form open, the assistant sees how it looks and can:

- **Explain a field**: what it means, which values it accepts and why the form does not let you save. The field is highlighted or receives the focus.
- **Choose a fixed-option value** when you ask for it, for example "set the type to Text". The field is highlighted and the chat announces the field and the value chosen. The highlight goes away when you change the value, ask another question or close the form.

It does not type text or pick related records: you do that. It also cannot see what you typed in password or encrypted fields. And, as always, it does not save the form.

## Ask about what the screen shows

On some screens, such as the review of a purchase invoice, the assistant also sees what the screen shows: the state, the issues, which buttons are available and why one is missing, and the rows with warnings. You can ask, for example, "why can I not accept the review?" or "which line has a warning?".

It only knows the open record, not others. A button shown as available means the screen displays it, not that the operation will be accepted. The assistant never presses screen buttons: you do.

## Talk to the assistant

If voice is enabled in your application, the button at the bottom-right of the text field shows waves (**Talk to the assistant**) while the field is empty, and an arrow (**Send question**) as soon as you type. You can switch between text and voice in the same conversation. If you do not see the waves, voice is not enabled or your account has no access to the assistant.

1. Choose how to talk with the **Talk to the assistant** button. The first time, the browser asks for permission to use the microphone; while you decide, the text field shows **Waiting for microphone permission**. If you block it, the chat tells you to allow access in the browser.
2. Speak. What you say appears in the chat as your message, before the answer, which the assistant reads aloud.

| Gesture on the button | Mode | How to use it |
| --- | --- | --- |
| A click | **Hands-free** | The assistant listens continuously and answers when you pause. You can interrupt it by speaking while it answers. |
| Press and hold | **Push to talk** | Speak while you hold the button down and release it to send. Each hold is one exchange: the microphone is released when you let go, the assistant answers aloud and the voice session closes by itself. |

In push to talk, a short click sends nothing: hold the button while you speak. If you release before the chat is ready, or without having said anything, nothing is sent and the session closes. To ask again, hold the button once more, even while the assistant is still answering: it cuts the answer and starts over. If you only want it to stop, click the pill (**Stop**): it cuts the voice at once and closes the session. With the keyboard, use Space or Enter the same way: a short press for hands-free, a held press for push to talk.

If your application offers only one of the two modes, the other gesture opens no session and the chat tells you which one to use.

When a session opens, the button becomes a pill with three dots and the word **Cancel**, and the text field shows **Connecting...**. When the channel is ready, the pill changes to **Stop** and the field shows **Listening...**. While you speak, the dots stretch into bars that follow the volume of your voice. After that, the field shows what the assistant is doing: **Thinking** or **Speaking**. Each phrase has a maximum length; if you go over it, the chat asks you for a shorter one.

In hands-free you can interrupt the assistant by speaking: as soon as you start, its voice is cut and the microphone keeps listening to you. An answer that is cut is not lost: the chat shows it in full. If you speak while the assistant is still working on the previous answer, it waits for that answer to finish and then takes your new phrase.

Spoken answers are shorter and written to be heard, with no lists or tables. The chat always keeps the full answer, whether you heard all of it or not.

In hands-free, press the pill to end the voice session: while it connects (**Cancel**) it cancels it, and afterwards (**Stop**) it cuts the audio and releases the microphone. In push to talk, the pill is the button you hold down: releasing it ends the exchange, and a click while the assistant thinks or speaks (**Stop**) cuts the answer and closes the session. If you collapse the chat or a guided tour hides it, the voice session ends. If your application session expires, the voice session ends and the chat explains why.

The assistant reads aloud only the text of the answer. Action buttons and manual citations stay in the chat. Voice questions count toward the monthly limit like written ones.

## Search with the command palette

The command palette is another way in. Open it with `Cmd K` (Mac) or `Ctrl K`, or with the **Search…** button in the header, and type what you want to do:

| Group | What it offers |
| --- | --- |
| **Actions** | The same guided actions as the assistant: open a screen or its creation form |
| **Go to** | The menu screens your account can access |
| **Manual** | Manual sections that match what you typed |
| **Assistant** | **Ask the assistant** with the text you typed |

With no text, the palette shows **On this screen**: the manual chapter of the current screen and its actions. The palette actions open the screen or the empty form, with no guided tour and no preselected options.

In short: the assistant answers from the manual and from what the screen shows, takes you to the screen and, if you want, preselects options; the rest, saving included, is yours to do.
