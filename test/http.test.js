import test from "node:test";
import assert from "node:assert/strict";
import { once } from "node:events";
import { request } from "node:http";
import { Client } from "@modelcontextprotocol/sdk/client/index.js";
import { StreamableHTTPClientTransport } from "@modelcontextprotocol/sdk/client/streamableHttp.js";
import { createHttpServer } from "../src/remote.js";
import { origin, version } from "../src/http.js";

async function start(t, options = {}) {
  const server = createHttpServer({ read: async () => { throw new Error("offline"); }, ...options });
  server.listen(0, "127.0.0.1");
  await once(server, "listening");
  t.after(() => {
    server.closeAllConnections();
    server.close();
  });
  return new URL("http://127.0.0.1:" + server.address().port + "/mcp");
}

async function connect(t, url) {
  const client = new Client({ name: "http-test", version: "1" });
  const transport = new StreamableHTTPClientTransport(url);
  t.after(() => client.close());
  await client.connect(transport);
  assert.equal(transport.sessionId, undefined);
  assert.equal(client.getServerVersion().version, version);
  return client;
}

const headers = { "Content-Type": "application/json", Accept: "application/json, text/event-stream" };
const message = JSON.stringify({ jsonrpc: "2.0", id: 1, method: "tools/list" });

test("independent clients list tools, call activities and share a single hub refresh", { timeout: 12000 }, async t => {
  const reads = [];
  const url = await start(t, {
    read: async path => {
      reads.push(path);
      await new Promise(resolve => setTimeout(resolve, 30));
      return '<script type="application/ld+json">{"@type":"ItemList","itemListElement":[{"url":"/virtual-oud.php","name":"Oud"}]}</script>';
    },
  });
  const clients = await Promise.all([connect(t, url), connect(t, url)]);
  assert.equal((await clients[0].listTools()).tools.length, 9);
  const data = await clients[1].readResource({ uri: "gemsmakers://collections" });
  assert.equal(JSON.parse(data.contents[0].text).length, 6);
  const pair = await clients[0].callTool({ name: "find_activities", arguments: { category: "space", with_category: "music" } });
  assert.equal(pair.structuredContent.results.length, 1);
  assert.deepEqual(reads, []);
  const searches = await Promise.all(clients.map(client =>
    client.callTool({ name: "search_tools", arguments: { query: "oud", category: "music" } })));
  for (const search of searches) {
    assert.equal(search.structuredContent.results[0].url, origin + "/virtual-oud.php");
    assert.equal(search.structuredContent.sources[0].source, "live");
  }
  assert.deepEqual(reads, ["music.php"]);
  const invalid = await clients[1].callTool({ name: "get_tool_details", arguments: { url: "https://example.org/" } });
  assert.equal(invalid.isError, true);
  assert.equal(reads.length, 1);
});

test("the loopback endpoint enforces origin, media type, route, message and size limits", async t => {
  const url = await start(t);
  const post = (body = message, overrides = {}, path = url) =>
    fetch(path, { method: "POST", headers: { ...headers, ...overrides }, body });
  const ok = await post(message, { Origin: origin });
  assert.equal(ok.status, 200);
  assert.equal(ok.headers.get("cache-control"), "no-store");
  assert.equal((await ok.json()).result.tools.length, 9);
  assert.equal((await fetch(url)).status, 405);
  assert.equal((await fetch(url, { method: "DELETE" })).headers.get("allow"), "POST");
  assert.equal((await post(message, { Origin: "https://other.example" })).status, 403);
  assert.equal((await post(message, { Origin: "null" })).status, 403);
  assert.equal((await post(message, { "Content-Type": "text/plain" })).status, 415);
  assert.equal((await post(message, { "Content-Encoding": "gzip" })).status, 415);
  assert.equal((await post(message, {}, new URL("/other", url))).status, 404);
  assert.equal((await post("[" + message + "]")).status, 400);
  assert.equal((await post("{")).status, 400);
  assert.equal((await post("x".repeat(17 * 1024))).status, 413);
  assert.equal((await post(message, { Accept: "text/html" })).status, 406);
});

test("Host is checked even with no Origin and oversized streamed requests are rejected", async t => {
  const url = await start(t);
  function send(host, body) {
    return new Promise((resolve, reject) => {
      const req = request(url, { method: "POST", headers: { ...headers, Host: host } }, res => {
        res.resume();
        resolve(res.statusCode);
      });
      req.on("error", reject);
      req.write(body);
      req.end();
    });
  }
  assert.equal(await send("other.example", message), 403);
  assert.equal(await send(url.host, "x".repeat(16500)), 413);
  assert.equal(await send(url.host, message), 200);
});

test("rate limits use only the address appended by the trusted proxy", async t => {
  const url = await start(t, { trustProxy: true });
  async function send(address) {
    const response = await fetch(url, { method: "POST", headers: { ...headers, "X-Forwarded-For": address }, body: "null" });
    await response.text();
    return response;
  }
  for (let n = 0; n < 90; n++) assert.equal((await send("192.0.2." + n + ", 192.0.2.100")).status, 400);
  const limited = await send("192.0.2.100");
  assert.equal(limited.status, 429);
  assert.equal(limited.headers.get("retry-after"), "60");
  assert.equal((await send("192.0.2.101")).status, 400);
});
