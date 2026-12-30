import { createServer as httpServer } from "node:http";
import { isIP } from "node:net";
import { StreamableHTTPServerTransport } from "@modelcontextprotocol/sdk/server/streamableHttp.js";
import { createServer } from "./server.js";
import { createCatalog } from "./catalog.js";
import { origin, readSite } from "./http.js";

const sizeLimit = 16 * 1024;
const maxRequests = 90;
const maxConcurrent = 12;

// The only listening address is loopback. A single trusted reverse proxy
// appends the real connecting address to X-Forwarded-For on this deployment.
function makeLimiter(trustProxy) {
  const counts = new Map();
  let reset = 0;
  return req => {
    const now = Date.now();
    if (now >= reset) {
      reset = now + 60_000;
      counts.clear();
    }
    const forwarded = trustProxy && req.headers["x-forwarded-for"]?.split(",").at(-1).trim();
    const key = forwarded && isIP(forwarded) ? forwarded : req.socket.remoteAddress;
    if (counts.size >= 4096 && !counts.has(key)) return false;
    const count = (counts.get(key) ?? 0) + 1;
    counts.set(key, count);
    return count <= maxRequests;
  };
}

function fail(res, status, message) {
  if (res.headersSent || res.destroyed) return;
  res.writeHead(status, { "Content-Type": "application/json", Connection: "close" });
  res.end(JSON.stringify({ jsonrpc: "2.0", error: { code: status === 400 ? -32600 : -32000, message }, id: null }));
}

export function createHttpServer({ read = readSite, trustProxy = false } = {}) {
  // Share the public listings, never a client's request, transport or session.
  const catalog = createCatalog({ read });
  const allowed = makeLimiter(trustProxy);
  let active = 0;
  const listener = httpServer({ requestTimeout: 15_000, headersTimeout: 10_000, keepAliveTimeout: 5000 },
    async (req, res) => {
      res.setHeader("Cache-Control", "no-store");
      res.setHeader("X-Content-Type-Options", "nosniff");
      if (req.url !== "/mcp") return fail(res, 404, "Unknown route");
      const local = "127.0.0.1:" + req.socket.localPort;
      if (![local, "gemsmakers.com"].includes(req.headers.host) ||
          (req.headers.origin !== undefined && req.headers.origin !== origin)) {
        return fail(res, 403, "Host or origin not allowed");
      }
      if (req.method !== "POST") {
        res.setHeader("Allow", "POST");
        return fail(res, 405, "Use an MCP client with Streamable HTTP");
      }
      if (!/^application\/json(?:;|$)/i.test(req.headers["content-type"] ?? "") || req.headers["content-encoding"]) {
        return fail(res, 415, "Expected an uncompressed application/json body");
      }
      if (!allowed(req) || active >= maxConcurrent) {
        res.setHeader("Retry-After", "60");
        return fail(res, 429, "Please retry later");
      }
      if (Number(req.headers["content-length"]) > sizeLimit) return fail(res, 413, "Request too large");
      active++;
      let server;
      try {
        const parts = [];
        let bytes = 0;
        for await (const chunk of req.iterator({ destroyOnReturn: false })) {
          bytes += chunk.length;
          if (bytes > sizeLimit) return fail(res, 413, "Request too large");
          parts.push(chunk);
        }
        let body;
        try { body = JSON.parse(Buffer.concat(parts).toString("utf8")); }
        catch { return fail(res, 400, "Invalid JSON"); }
        if (!body || typeof body !== "object" || Array.isArray(body)) return fail(res, 400, "Send one JSON-RPC message");
        server = createServer({ read, catalog });
        const transport = new StreamableHTTPServerTransport({ sessionIdGenerator: undefined, enableJsonResponse: true });
        await server.connect(transport);
        await transport.handleRequest(req, res, body);
      } catch {
        fail(res, 500, "Request failed");
      } finally {
        active--;
        if (server) await server.close().catch(() => {});
      }
    });
  listener.maxConnections = 32;
  listener.setTimeout(22_000);
  return listener;
}
