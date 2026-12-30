import { readdirSync, readFileSync } from "node:fs";
import { execFileSync } from "node:child_process";
import assert from "node:assert/strict";

const files = ["index.js"];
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
assert.equal(registry.packages[0].identifier, pkg.name);
assert.equal(registry.packages[0].version, pkg.version);
assert.equal(json("glama.json").name, pkg.name);
assert.equal(json("package-lock.json").version, pkg.version);
console.log("Checked " + files.length + " JavaScript files and package metadata.");
