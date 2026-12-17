import { randomUUID } from "node:crypto";
import { writeFile } from "node:fs/promises";
import { join } from "node:path";

// Only files created by this process are addressable. No user-supplied paths.
export function createDocuments(directory) {
  const paths = new Map();
  return {
    async save(buffer) {
      if (!Buffer.isBuffer(buffer) || buffer.subarray(0, 5).toString("latin1") !== "%PDF-") {
        return null;
      }
      const id = randomUUID();
      const path = join(directory, id + ".pdf");
      await writeFile(path, buffer, { flag: "wx", mode: 0o600 });
      paths.set(id, path);
      return id;
    },
    lookup(id) {
      return paths.get(id);
    },
  };
}
