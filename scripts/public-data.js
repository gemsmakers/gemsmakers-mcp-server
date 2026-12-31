import assert from "node:assert/strict";
import { readFileSync, writeFileSync } from "node:fs";
import { Client } from "@modelcontextprotocol/sdk/client/index.js";
import { InMemoryTransport } from "@modelcontextprotocol/sdk/inMemory.js";
import { createServer } from "../src/server.js";
import { findActivities } from "../src/discover.js";
import { hubs } from "../src/featured.js";
import { link, name, version } from "../src/http.js";

// Keep the classroom, protocol examples and public discovery manifest in sync.
// Generate without fetching any external page or copying a private config file.
function sync(file, value) {
  const text = JSON.stringify(value, null, 2) + "\n";
  if (process.argv.includes("--write")) writeFileSync(file, text);
  else assert.ok(readFileSync(file, "utf8") === text, file + " is out of date. Run npm run generate.");
}

const registry = JSON.parse(readFileSync("server.json"));
const server = createServer({ read: async () => { throw new Error("offline"); } });
const client = new Client({ name: "manifest", version });
const [front, back] = InMemoryTransport.createLinkedPair();
await server.connect(back);
try {
  await client.connect(front);
  const { tools } = await client.listTools();
  const { resources } = await client.listResources();
  sync("docs/well-known-mcp.json", {
    name, version, title: registry.title, description: registry.description,
    icons: registry.icons, homepage: registry.websiteUrl, repository: registry.repository.url,
    transport: registry.remotes[0], remotes: registry.remotes,
    openapi: link("openapi.json"), llms_txt: link("llms.txt"),
    llms_full_txt: link("llms-full.txt"), oembed: link("oembed.php"),
    classroom: link("classroom/"), tools, resources,
  });
  sync("classroom/activities.json", {
    topics: Object.fromEntries(Object.entries(hubs).map(([key, path]) => [key, link(path)])),
    activities: findActivities().results,
  });
} finally {
  await client.close();
  await server.close();
}
