---
route: /auditing/http-communication
---

# HTTP communications

This screen keeps a record of the calls the application makes to other systems, for example to SAP: which system each one went to, how it ended, how long it took and, for the integrations that allow it, what was sent and what was received. It is a read-only screen: nobody can create, edit or delete an entry, and it offers none of those actions. It is used by people who need to check what was exchanged with an external system.

## Browse the communications

To search, filter, sort, choose columns and export, see [Lists](/manual/general.02-listados).

The list shows, for each call, its **Sequence**, **System**, **Capture level**, **Method**, **URL**, **Status**, **Duration (ms)**, **Error**, **Actor kind**, **Actor**, **Tenants**, **Correlation id**, **Business key** and **Call started**. By default the most recently recorded calls come first. If there are no results, it shows "No HTTP communications found."

A call can take a few seconds to appear in the list after it is made.

The **Status** is the response code of the other system. If it is empty, the call failed before any response arrived and the **Error** explains why.

The **Actor kind** tells who made the call: an **Account** (a person with an open session), the **System** (an automatic process) or **Anonymous**.

The **Capture level** tells how much of the call was kept:

| Level | What is kept |
| --- | --- |
| Metadata | Only the data of the call: system, method, URL, status, duration and who made it. No headers or bodies are kept |
| Payload | Also the headers and the bodies of the request and the response |

## Find the calls of one matter

When an integration ties its calls to a business matter, for example a shipment, all of them carry the same **Business key**.

1. Type the key in the search box of the list.
2. Review the calls that appear: only those with that key are shown.
3. To narrow by system, also filter by **System**.
4. Sort by **Call started** to read them in the order they were made.

## View the detail of a call

1. On the row of the call, open the actions menu and press **View**.
2. In **Communication details**, review the **System**, **Method**, **URL**, **Status**, **Duration (ms)**, **Error** and who made it.
3. Read the **Request headers** and the **Response headers**.
4. Further down, read the **Request body** and the **Response body**.
5. Press **Back** to return to the list.

How to read the detail:

- Protected values, such as credentials and keys, appear as `[masked]`: the screen never shows their content.
- The body sizes give the bytes of the original body. If **Request body truncated** or **Response body truncated** says **Yes**, the stored body is shorter than the original: only its beginning is kept.
- Each body can show a message instead of content:

| Message | Meaning |
| --- | --- |
| Not stored | The body existed but was not kept: it was too large, it was not text or it could not be fully protected |
| Not captured (Metadata level) | The integration only keeps the data of the call, never the bodies |
| No body | The call had no body |

- The headers appear as `null` on a call of **Metadata** level.
- When a person made the call on behalf of another (impersonation), the **Actor** is the impersonated person and **Impersonated by** shows who impersonated them. If there was no impersonation, it stays empty.

## How long the communications are kept

Each entry is permanently deleted after a retention period set by whoever administers the application. A deleted entry cannot be recovered.
