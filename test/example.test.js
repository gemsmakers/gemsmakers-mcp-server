import test from "node:test";
import assert from "node:assert/strict";
import { execFile } from "node:child_process";
import { promisify } from "node:util";

const run = promisify(execFile);

test("the documented example works without internet and prints both activity steps", async () => {
  const { stdout, stderr } = await run(process.execPath, ["examples/lesson.js", "--local", "fashion", "archaeology"]);
  assert.equal(stderr, "");
  assert.match(stdout, /classroom\/#archaeology-fashion/);
  assert.match(stdout, /1\. Ancient Indigo & Madder Dye Lab/);
  assert.match(stdout, /2\. 3D Handbag Size & Fit Studio/);
  assert.doesNotMatch(stdout, /\.pdf/);
});

test("the offline lesson example defaults to the printable pulsar comparison", async () => {
  const { stdout } = await run(process.execPath, ["examples/lesson.js", "--local"]);
  assert.match(stdout, /GemsMakers-Pulsar-Lab\.pdf/);
});
