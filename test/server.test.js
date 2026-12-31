import test from "node:test";
import assert from "node:assert/strict";
import { Client } from "@modelcontextprotocol/sdk/client/index.js";
import { InMemoryTransport } from "@modelcontextprotocol/sdk/inMemory.js";
import { StdioClientTransport } from "@modelcontextprotocol/sdk/client/stdio.js";
import { createServer } from "../index.js";

const calculatorArgs = {
  bullion_melt: { weight_g: 10, karat: 18, spot_per_oz: 2500 },
  specific_gravity: { weight_air: 10, weight_water: 9 },
  watch_beat_math: { bph: 28800 },
  beam_deflection: { load_n: 1000, length_m: 2, elasticity_gpa: 200, inertia_cm4: 100 },
  fossil_age_overlap: { taxa: "Scaphites,Belemnitella" },
  archaeological_dating: { rd_number: 250000 },
};

async function setup(t, read = async () => { throw new Error("offline"); }) {
  const server = createServer({ read });
  const client = new Client({ name: "protocol-test", version: "1" });
  const [a, b] = InMemoryTransport.createLinkedPair();
  await Promise.all([server.connect(a), client.connect(b)]);
  t.after(async () => { await client.close(); await server.close(); });
  return client;
}

test("MCP tool list advertises 9 read-only tools, strict schemas and line load units", async t => {
  const client = await setup(t);
  const { tools } = await client.listTools();
  assert.deepEqual(tools.map(x => x.name).sort(),
    [...Object.keys(calculatorArgs), "find_activities", "get_tool_details", "search_tools"].sort());
  for (const { inputSchema, annotations } of tools) {
    assert.equal(annotations.readOnlyHint, true);
    assert.equal(inputSchema.additionalProperties, false);
  }
  const beam = tools.find(tool => tool.name === "beam_deflection");
  assert.match(beam.inputSchema.properties.load_n.description, /N\/m/);
});

test("MCP clients receive the server identity and help for every argument", async t => {
  const client = await setup(t);
  const info = client.getServerVersion();
  assert.equal(info.title, "GemsMakers Interactive Explorer");
  assert.equal(info.websiteUrl, "https://gemsmakers.com/developers.php#mcp");
  assert.ok(info.icons?.length);
  for (const icon of info.icons) {
    assert.equal(new URL(icon.src).origin, "https://gemsmakers.com");
    assert.equal(icon.mimeType, "image/png");
    assert.ok(icon.sizes?.length);
  }
  for (const tool of (await client.listTools()).tools) {
    assert.ok(tool.description?.trim(), tool.name);
    for (const [key, field] of Object.entries(tool.inputSchema.properties)) {
      assert.ok(field.description?.trim(), tool.name + "." + key + " needs a description");
    }
  }
});

test("legacy inputs and dating reach only their own fixed action, with structured and text output", async t => {
  const client = await setup(t, async path => {
    const [route, query] = path.split("?");
    assert.equal(route, "api/v1/calculate.php");
    const { action, ...inputs } = Object.fromEntries(new URLSearchParams(query));
    return JSON.stringify({ status: "success", action, results: inputs });
  });
  for (const [name, args] of Object.entries(calculatorArgs)) {
    const response = await client.callTool({ name, arguments: args });
    assert.ok(!response.isError, response.content[0].text);
    const data = JSON.parse(response.content[0].text);
    assert.deepEqual(data, response.structuredContent);
    assert.equal(data.action, name);
    for (const [key, value] of Object.entries(args)) assert.equal(data.results[key], String(value));
  }
});

test("bad inputs never reach the network", async t => {
  let reads = 0;
  const client = await setup(t, async () => { reads++; return ""; });
  for (const [name, args] of [
    ["search_tools", { limit: 0 }], ["search_tools", { category: "jewelry" }],
    ["find_activities", { category: "games", with_category: "games" }],
    ["get_tool_details", { url: "https://example.com/" }],
    ["bullion_melt", { weight_g: 10, purity_pct: 0, spot_per_oz: 2500 }],
    ["bullion_melt", { weight_g: 10, spot_per_oz: 0 }],
    ["specific_gravity", { weight_air: 10, weight_water: 0 }],
    ["watch_beat_math", { bph: 1234, action: "search_tools" }],
    ["fossil_age_overlap", { taxa: "one," }], ["specific_gravity", { weight_air: 3, weight_water: 3 }],
    ["archaeological_dating", {}], ["archaeological_dating", { letter: "a" }],
    ["archaeological_dating", { hallmark_office: "London" }],
  ]) assert.equal((await client.callTool({ name, arguments: args })).isError, true, name);
  assert.equal(reads, 0);
});

test("API failure is reported to the client as a tool error", async t => {
  const client = await setup(t, async () => JSON.stringify({ status: "error" }));
  const result = await client.callTool({ name: "archaeological_dating", arguments: { backstamp: "England" } });
  assert.equal(result.isError, true);
});

test("search stays local, supports both spellings and fetches only the selected hub", async t => {
  const reads = [];
  const client = await setup(t, async path => { reads.push(path); throw new Error("offline"); });
  for (const category of ["archeology", "archaeology"]) {
    const result = await client.callTool({ name: "search_tools", arguments: { category, query: "Viking navigation" } });
    assert.equal(result.structuredContent.results[0].category, "archaeology");
    assert.equal(result.structuredContent.sources[0].source, "featured");
  }
  assert.deepEqual(reads, ["archaeology.php"]);
});

test("offline resource and paired activities require no HTTP", async t => {
  let reads = 0;
  const client = await setup(t, async () => { reads++; });
  const { resources } = await client.listResources();
  assert.equal(resources[0].uri, "gemsmakers://collections");
  const { contents } = await client.readResource({ uri: resources[0].uri });
  assert.equal(JSON.parse(contents[0].text).length, 6);
  const pair = await client.callTool({ name: "find_activities", arguments: { category: "space", with_category: "music" } });
  const steps = pair.structuredContent.results[0].steps;
  assert.deepEqual(steps.map(x => x.category), ["music", "space"]);
  assert.equal(reads, 0);
});

test("stdio CLI starts, negotiates MCP, and answers a request", { timeout: 12000 }, async () => {
  const transport = new StdioClientTransport({ command: process.execPath, args: ["index.js"] });
  const client = new Client({ name: "cli-test", version: "1" });
  try {
    await client.connect(transport);
    assert.equal((await client.listTools()).tools.length, 9);
    const response = await client.callTool({ name: "find_activities", arguments: { category: "fashion" } });
    assert.ok(response.structuredContent.results.length > 0);
  } finally {
    await client.close();
  }
});
