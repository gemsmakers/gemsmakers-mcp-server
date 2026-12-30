import { readdirSync, readFileSync } from "node:fs";
import { execFileSync } from "node:child_process";
import assert from "node:assert/strict";

const files = ["index.js", "serve.js", "classroom/classroom.js"];
for (const dir of ["src", "scripts", "test"]) {
  for (const file of readdirSync(dir)) {
    if (file.endsWith(".js")) files.push(dir + "/" + file);
  }
}
for (const path of files) execFileSync(process.execPath, ["--check", path], { stdio: "inherit" });
const json = file => JSON.parse(readFileSync(file, "utf8"));
const pkg = json("package.json");
const registry = json("server.json");
assert.equal(registry.name, pkg.mcpName);
assert.equal(registry.version, pkg.version);
assert.deepEqual(registry.remotes, [{ type: "streamable-http", url: "https://gemsmakers.com/mcp" }]);
await import("./public-data.js");
const lessons = json("classroom/activities.json").activities;
for (const lesson of lessons) {
  const id = lesson.steps.map(step => step.category).join("-");
  assert.equal(lesson.lesson_url, "https://gemsmakers.com/classroom/#" + id);
}
assert.ok(readFileSync("classroom/GemsMakers-Pulsar-Lab.pdf").subarray(0, 5).equals(Buffer.from("%PDF-")));
const thumbnail = readFileSync("classroom/pulsars.png");
assert.equal(thumbnail.readUInt32BE(16), 1200);
assert.equal(thumbnail.readUInt32BE(20), 630);
assert.equal(json("glama.json").name, pkg.name);
assert.equal(json("package-lock.json").version, pkg.version);
console.log("Checked " + files.length + " JavaScript files and package metadata.");
