#!/usr/bin/env node
import { realpathSync } from "node:fs";
import { fileURLToPath } from "node:url";
import { StdioServerTransport } from "@modelcontextprotocol/sdk/server/stdio.js";
import { createServer } from "./src/server.js";

export { createServer };

if (process.argv[1] && realpathSync(process.argv[1]) === fileURLToPath(import.meta.url)) {
  createServer().connect(new StdioServerTransport()).catch(error => {
    console.error("Could not start GemsMakers MCP:", error.message);
    process.exitCode = 1;
  });
}
