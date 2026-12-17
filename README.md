# NextAI · Which PDF answered the question?

Two people upload files called `notes.pdf`. One says “Meet in room 12,” the other “Meet in room 44.” The Express backend needs to pick the right document before a model sees either passage.

## Switch documents without changing the question

Try “Where do we meet?” with these fictional files. A and B stand for the opaque IDs returned on upload.

| Request to [the server](server.js) | Document selected |
| --- | --- |
| Upload A, then B, in one browser | The `nextai_doc` cookie now selects B. |
| Ask with the cookie alone | B, containing room 44. |
| Keep the cookie and send A in `X-Document-Id` | A, containing room 12. The explicit header takes priority. |
| Restart the server and ask with A again | HTTP 404. The old ID cannot silently select B or the bundled sample. |

This traces source selection. The generated reply is plain text with no citations. Check it against the selected file. IDs distinguish documents within a process and provide no user authentication.

## Check document selection offline

With Node.js 18 or later, run the storage test directly. It uses temporary
files and synthetic headers and needs no dependencies or credentials.

```sh
node --test documents.test.js
```

Two uploads named `notes.pdf` should never overwrite one another.
[The document store](documents.js) generates an ID for each upload and
looks up only IDs issued by the current process. The test also checks
invalid headers, unknown IDs and the effect of a server restart.

<details>
<summary>Run the API and review the request contract</summary>

Run `npm ci` and `npm start` from the project root. The default port is
8080. A request to `GET /` should return `healthy` without performing
retrieval. The optional `PORT` and server-side `OPENAI_API_KEY` settings
can be supplied through a private `.env`.

| Request | Expected behavior |
| --- | --- |
| `POST /upload` | Send one multipart field named `file` with a PDF up to 10 MiB. Keep the `X-Document-Id` response header private. |
| `GET /chat?question=...` | Supply the ID in `X-Document-Id` or use the same client's `nextai_doc` cookie. A missing selection uses `uploads/why_create_personal_ai.pdf`. |
| Empty question or expired ID | Returns 400 or 404 respectively, before calling the model. |

Older clients that relied on the last upload across the entire server
must now retain their own ID or cookie.

</details>

## What happens to the text?

[chat.js](chat.js) loads the PDF and splits it into chunks of up to
500 characters with no overlap. Embeddings populate a temporary vector
store. The final prompt asks for at most three sentences and tells the
model to acknowledge missing information. There is no frontend or persistent conversation here.

Every chat can send text to an external provider and incur embedding and
generation charges. The historical LangChain version and model identifier
may require updating for a current service. The upload check recognizes
the PDF header only. Files remain in `uploads/` after the process exits.
Keep this unauthenticated example private and use non-sensitive samples.
