import "server-only";
import fs from "node:fs/promises";
import path from "node:path";
import { put, get, del } from "@vercel/blob";

// Uploaded paper photos/PDFs go to Vercel Blob in production (serverless functions have
// no permanent disk). Locally, without a Blob token, they are written to .data/uploads.
const blobEnabled = () => Boolean(process.env.BLOB_READ_WRITE_TOKEN);
const access = () => (process.env.BLOB_ACCESS === "public" ? "public" : "private");
const LOCAL_DIR = path.join(process.cwd(), ".data", "uploads");

export async function saveFile(pathname, buffer, contentType) {
  if (blobEnabled()) {
    const blob = await put(pathname, buffer, { access: access(), contentType, addRandomSuffix: true });
    return { key: blob.url, contentType, size: buffer.length };
  }
  if (process.env.VERCEL) {
    throw new Error("BLOB_READ_WRITE_TOKEN is missing: connect a Vercel Blob store to this project.");
  }
  const target = path.join(LOCAL_DIR, pathname);
  await fs.mkdir(path.dirname(target), { recursive: true });
  await fs.writeFile(target, buffer);
  return { key: `local:${pathname}`, contentType, size: buffer.length };
}

export async function readFile(key) {
  if (key.startsWith("local:")) {
    const target = path.join(LOCAL_DIR, key.slice("local:".length));
    if (!target.startsWith(LOCAL_DIR)) return null;
    try {
      return await fs.readFile(target);
    } catch {
      return null;
    }
  }
  const result = await get(key, { access: access() });
  if (!result) return null;
  return Buffer.from(await new Response(result.stream).arrayBuffer());
}

export async function deleteFiles(keys) {
  const remote = keys.filter((k) => !k.startsWith("local:"));
  if (remote.length && blobEnabled()) await del(remote);
  await Promise.all(
    keys
      .filter((k) => k.startsWith("local:"))
      .map((k) => fs.rm(path.join(LOCAL_DIR, k.slice(6)), { force: true })),
  );
}

/** Checks the real file signature, not just the browser-supplied type. */
export function sniffType(buffer) {
  const b = buffer;
  if (b.length > 3 && b[0] === 0xff && b[1] === 0xd8 && b[2] === 0xff) return "image/jpeg";
  if (b.length > 8 && b.subarray(0, 8).equals(Buffer.from([0x89, 0x50, 0x4e, 0x47, 0x0d, 0x0a, 0x1a, 0x0a])))
    return "image/png";
  if (b.length > 12 && b.toString("ascii", 0, 4) === "RIFF" && b.toString("ascii", 8, 12) === "WEBP")
    return "image/webp";
  if (b.length > 5 && b.toString("ascii", 0, 5) === "%PDF-") return "application/pdf";
  return null;
}
