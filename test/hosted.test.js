import test from "node:test";
import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import { Client } from "@modelcontextprotocol/sdk/client/index.js";
import { StreamableHTTPClientTransport } from "@modelcontextprotocol/sdk/client/streamableHttp.js";
import { link, name, version } from "../src/http.js";

const manifest = JSON.parse(readFileSync(new URL("../docs/well-known-mcp.json", import.meta.url)));

test("the public service matches the release and answers through the SDK", { timeout: 60000 }, async () => {
  const client = new Client({ name: "gemsmakers-release-test", version });
  try {
    await client.connect(new StreamableHTTPClientTransport(new URL(link("mcp"))));
    const info = client.getServerVersion();
    assert.equal(info.name, name);
    assert.equal(info.version, version);
    assert.equal(info.title, manifest.title);
    assert.equal(info.websiteUrl, manifest.homepage);
    assert.deepEqual(info.icons, manifest.icons);
    await client.ping();
    assert.deepEqual((await client.listTools()).tools, manifest.tools);
    assert.deepEqual((await client.listResources()).resources, manifest.resources);
    const activity = await client.callTool({ name: "find_activities", arguments: { category: "space", with_category: "music" } });
    assert.equal(activity.structuredContent.results[0].worksheet_url, link("classroom/GemsMakers-Pulsar-Lab.pdf"));
    const result = await client.callTool({ name: "search_tools", arguments: { query: "hear a spinning star" } });
    assert.equal(result.structuredContent.results[0].url, link("pulsarstarsounds.php"));
    assert.equal(result.structuredContent.sources.length, 6);
    assert.ok(result.structuredContent.sources.every(source => source.source === "live"));
    const watch = await client.callTool({ name: "watch_beat_math", arguments: { bph: 28800 } });
    assert.equal(watch.structuredContent.results.escapement_frequency_hz, 4);
    const bad = await client.callTool({ name: "get_tool_details", arguments: { url: "https://example.org/" } });
    assert.equal(bad.isError, true);
  } finally {
    await client.close();
  }
});
