import { readFileSync } from "node:fs";

export const { name, version } = JSON.parse(readFileSync(new URL("../package.json", import.meta.url)));
export const origin = "https://gemsmakers.com";
export const link = path => origin + "/" + path;

// Only code-owned endpoints are fetched. Never follow a URL supplied by a
// caller, search result, redirect or piece of embedded page metadata.
export async function readSite(path, { fetchImpl = fetch, maxBytes = 2_000_000, timeout = 6500 } = {}) {
  const url = new URL(link(path));
  if (url.origin !== origin || url.username || url.password) throw new Error("Invalid origin");
  const res = await fetchImpl(url, {
    headers: { "User-Agent": name + "/" + version },
    redirect: "error",
    signal: AbortSignal.timeout(timeout),
  });
  if (!res.ok || !res.body) {
    await res.body?.cancel();
    throw new Error("GemsMakers returned HTTP " + res.status);
  }
  const decoder = new TextDecoder();
  let data = "", size = 0;
  for await (const chunk of res.body) {
    size += chunk.byteLength;
    if (size > maxBytes) throw new Error("GemsMakers response too large");
    data += decoder.decode(chunk, { stream: true });
  }
  return data + decoder.decode();
}
