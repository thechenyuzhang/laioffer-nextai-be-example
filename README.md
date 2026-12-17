# NextAI · Ask a question about one PDF

This Express example isolates the backend of document question answering.
A client selects a PDF, then sends a question. The server rebuilds a
small in-memory index, retrieves matching text and returns a short reply.
There is no frontend or persistent conversation in this repository.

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

## Local API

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

## What happens to the text?

[chat.js](chat.js) loads the PDF and splits it into chunks of up to
500 characters with no overlap. Embeddings populate a temporary vector
store. The final prompt asks for at most three sentences and tells the
model to acknowledge missing information. The API returns plain text
without source passages, so verify important claims against the PDF.

Every chat can send text to an external provider and incur embedding and
generation charges. The historical LangChain version and model identifier
may require updating for a current service. The upload check recognizes
the PDF header only. Files remain in `uploads/` after the process exits.
Keep this unauthenticated example private and use non-sensitive samples.
