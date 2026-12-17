import "dotenv/config";
import express from "express";
import cors from "cors";
import multer from "multer";
import { fileURLToPath } from "node:url";
import { createDocuments } from "./documents.js";
import chat from "./chat.js";

const app = express();
app.use(cors({ exposedHeaders: ["X-Document-Id"] }));

const documents = createDocuments(fileURLToPath(new URL("./uploads/", import.meta.url)));
const upload = multer({ storage: multer.memoryStorage(), limits: { fileSize: 10 * 1024 * 1024 } });
const PORT = process.env.PORT || 8080;

app.get("/", (req, res) => res.send("healthy"));

app.post("/upload", upload.single("file"), async (req, res) => {
  try {
    const id = await documents.save(req.file?.buffer);
    if (!id) return res.status(400).send("Attach a PDF in the file field.");
    res.set("Cache-Control", "no-store");
    res.set("X-Document-Id", id);
    res.cookie("nextai_doc", id, { httpOnly: true, sameSite: "strict", path: "/chat" });
    res.send("PDF uploaded successfully.");
  } catch {
    res.status(500).send("Cannot save this upload.");
  }
});

app.get("/chat", async (req, res) => {
  res.set("Cache-Control", "no-store");
  const { question } = req.query;
  if (typeof question !== "string" || !question.trim()) {
    return res.status(400).send("A question is required.");
  }
  const id = req.get("X-Document-Id") ?? req.headers.cookie?.match(/(?:^|;\s*)nextai_doc=([^;]*)/)?.[1];
  const path = documents.lookup(id);
  if (id !== undefined && !path) {
    return res.status(404).send("Document unavailable. Please upload again.");
  }
  try {
    // An absent ID selects the bundled sample, never another user's last upload.
    const response = await chat(path, question.trim());
    res.send(response.text);
  } catch {
    res.status(502).send("Unable to answer this question.");
  }
});

app.use((error, req, res, next) => {
  if (res.headersSent) return next(error);
  if (!(error instanceof multer.MulterError)) return res.status(400).send("Invalid request.");
  const tooLarge = error.code === "LIMIT_FILE_SIZE";
  res.status(tooLarge ? 413 : 400).send(tooLarge ? "PDF exceeds 10 MiB." : "Invalid upload.");
});

app.listen(PORT, () => {
  console.log("Server is running on port", PORT);
});
