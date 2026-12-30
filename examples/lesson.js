// Run from the repository after npm ci. No model, API key or account required.
import { Client } from "@modelcontextprotocol/sdk/client/index.js";
import { StreamableHTTPClientTransport } from "@modelcontextprotocol/sdk/client/streamableHttp.js";
import { StdioClientTransport } from "@modelcontextprotocol/sdk/client/stdio.js";
import { fileURLToPath } from "node:url";

const args = process.argv.slice(2);
const local = args[0] === "--local";
if (local) args.shift();
const [category = "music", with_category = "space"] = args;
if (args.length === 1 || args.length > 2) {
  console.error("Choose two different subjects, for example npm run lesson -- music space");
  process.exit(1);
}
const client = new Client({ name: "classroom-example", version: "1.0.0" });
const transport = local
  ? new StdioClientTransport({
      command: process.execPath,
      args: [fileURLToPath(new URL("../index.js", import.meta.url))],
    })
  : new StreamableHTTPClientTransport(new URL("https://gemsmakers.com/mcp"));

try {
  await client.connect(transport);
  const response = await client.callTool({
    name: "find_activities", arguments: { category, with_category },
  });
  if (response.isError) {
    throw new Error("Choose two different subjects from music, games, space, fashion, science and archaeology.");
  }
  const activity = response.structuredContent.results[0];
  console.log(activity.title + "\n" + activity.lesson_url);
  for (const [i, step] of activity.steps.entries()) {
    console.log("\n" + (i + 1) + ". " + step.title + "\n" + step.try_it + "\n" + step.url);
  }
  console.log("\n" + activity.question);
  if (activity.worksheet_url) console.log("Printable worksheet and teacher key\n" + activity.worksheet_url);
} catch (error) {
  console.error(error.message);
  process.exitCode = 1;
} finally {
  await client.close();
}
