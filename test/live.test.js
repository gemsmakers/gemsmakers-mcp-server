import test from "node:test";
import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import { createCatalog, details } from "../src/catalog.js";
import { calculate } from "../src/calculations.js";
import { search } from "../src/discover.js";
import { featured } from "../src/featured.js";
import { readSite, link, origin } from "../src/http.js";

const catalog = createCatalog();

test("all six real hubs load, with every featured page still listed", async () => {
  const { sources, items } = await catalog();
  console.log(sources.map(s => s.category + " " + s.count).join(", "));
  assert.equal(sources.length, 6);
  for (const source of sources) {
    assert.equal(source.source, "live", source.category);
    assert.ok(source.count > 0);
  }
  for (const pick of featured.values()) {
    assert.ok(items.some(x => x.category === pick.category && x.path === pick.path), pick.path);
  }
  assert.ok(items.some(i => i.category === "games" && i.controls));
});

for (const [query, expected] of [
  ["play a 3D oud", "virtual-oud.php"],
  ["dolphin game", "oceanjourney.php"],
  ["black holes", "how-black-holes-work/"],
  ["handbag size", "handbag-size-fit-3d/"],
  ["how do ships float", "how-do-ships-float/"],
  ["can I hear a spinning star", "pulsarstarsounds.php"],
  ["Viking navigation lab", "viking-uunartoq-calcite-sunstone-compass-lab.php"],
  ["play an ancient instrument", "jiahu-9000yr-crane-bone-flute-lab.php"],
  ["space game", "ringrush.php"],
]) {
  test("live search for " + query, async () => {
    const results = search(await catalog(), { query }).results;
    assert.equal(results[0]?.url, link(expected));
  });
}

test("real page details include application features and questions", async () => {
  const oud = await details(catalog, readSite, link("virtual-oud.php"));
  assert.equal(oud.page_status, "fetched");
  assert.ok(oud.features?.length && oud.faq?.length);
});

for (const [action, args, metric, value] of [
  ["archaeological_dating", { rd_number: 250000 }, "terminus_post_quem_tpq", 1895],
  ["bullion_melt", { weight_g: 10, karat: 18, spot_per_oz: 2500 }, "pure_metal_grams", 7.5],
  ["specific_gravity", { weight_air: 10, weight_water: 9 }, "specific_gravity", 10],
  ["watch_beat_math", { bph: 28800 }, "escapement_frequency_hz", 4],
  ["beam_deflection", { load_n: 1000, length_m: 2, elasticity_gpa: 200, inertia_cm4: 100 }, "max_midspan_deflection_mm", 1.042],
  ["fossil_age_overlap", { taxa: "Scaphites,Belemnitella" }, "concurrent_range_zone_valid", true],
]) {
  test("GemsMakers API contract for " + action, async () => {
    const { results } = await calculate(action, args, readSite);
    assert.equal(results[metric], value);
  });
}

test("registry icons are live PNGs of the advertised size", async () => {
  const { icons } = JSON.parse(readFileSync(new URL("../server.json", import.meta.url)));
  for (const icon of icons) {
    assert.equal(new URL(icon.src).origin, origin);
    const response = await fetch(icon.src, { redirect: "error", signal: AbortSignal.timeout(10000) });
    assert.equal(response.status, 200, icon.src);
    assert.equal(response.headers.get("content-type")?.split(";")[0], "image/png");
    const image = Buffer.from(await response.arrayBuffer());
    assert.equal(image.subarray(0, 8).toString("hex"), "89504e470d0a1a0a");
    assert.deepEqual(icon.sizes, [image.readUInt32BE(16) + "x" + image.readUInt32BE(20)]);
  }
});
