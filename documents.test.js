import test from "node:test";
import assert from "node:assert/strict";
import { mkdtemp, readFile, readdir, rm } from "node:fs/promises";
import { tmpdir } from "node:os";
import { join } from "node:path";
import { createDocuments } from "./documents.js";

test("only uploaded PDF headers get an ID and each ID selects one file", async (t) => {
  const directory = await mkdtemp(join(tmpdir(), "pdf-check-"));
  t.after(() => rm(directory, { recursive: true, force: true }));
  const docs = createDocuments(directory);
  assert.equal(await docs.save(undefined), null);
  assert.equal(await docs.save(Buffer.from("text")), null);
  assert.deepEqual(await readdir(directory), []);
  const a = await docs.save(Buffer.from("%PDF-first"));
  const b = await docs.save(Buffer.from("%PDF-second"));
  assert.notEqual(a, b);
  assert.equal(await readFile(docs.lookup(a), "utf8"), "%PDF-first");
  assert.equal(await readFile(docs.lookup(b), "utf8"), "%PDF-second");
  assert.equal(docs.lookup("../other.pdf"), undefined);
  assert.equal(createDocuments(directory).lookup(a), undefined);
});
